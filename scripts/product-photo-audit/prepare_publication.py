"""Stage only explicitly reviewed photo additions; never mutate catalog or deploy."""
import argparse, re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from collect_photos import read, atomic, allowed, host, checkpoint_identity, BAD, retailer_config, namekey, explicit_non_single_offer
from audit_existing_photos import repair_needed

RESTRICTION_MARKERS=('prior_permission','explicit_unauthorized','restricts_off_service','prohibited','takedown','restricted_commercial_reuse','restricted_source_no_permission')

def restricted(record):
    return (record.get('takedownRequested') or record.get('reuseProhibited') or record.get('collectionAccessDenied')
            or any(x in str(record.get('rightsStatus') or '').lower() for x in RESTRICTION_MARKERS))

def independently_permitted_source(p,a,policy):
    """Exact per-ID separately permitted photo, never a general brand exemption."""
    if restricted(a) or a.get('reuseBasis') not in ('license','permission','affiliate_asset','public_domain'):
        return False
    # Explicitly restricted assets still need a permitted alternative; do not require a second provenance document.
    if not isinstance(a.get('rightsEvidence'),str) or not a['rightsEvidence'].strip():
        return False
    e=retailer_config(p,policy)
    if not e or restricted(e) or a.get('sourcePage')!=e['page'] or a.get('image') not in e['image_urls']:
        return False
    cfg=policy.get(p.get('brand')) or {}
    if cfg.get('takedownRequested') or 'takedown' in str(cfg.get('rightsStatus') or '').lower():
        return False
    # Do not treat a new URL on the same origin or CDN as independent.
    denied=set(cfg.get('page_hosts',[]))|set(cfg.get('image_hosts',[]))|set(cfg.get('image_path_prefixes',{}))
    try:
        for u in (cfg.get('officialSource'),cfg.get('termsUrl'),p.get('officialUrl')):
            if u: denied.add(host(u))
        denied={h.lower().removeprefix('www.') for h in denied if h}
        if not denied: return False
        for h in (host(e['page']),host(a['image'])):
            h=h.lower().removeprefix('www.')
            if not h or any(h==d or h.endswith('.'+d) or d.endswith('.'+h) for d in denied): return False
    except (ValueError,TypeError,AttributeError):
        return False
    return True

def shared_thumbnail_allowed(key,p,a,c,byid,photos,candidates,approvals,policy):
    """Allow one explicitly verified same-product size-option photo.
    The source must already be published and independently reviewed. No inferred
    duplicate mapping, cross-brand/name/category reuse or restricted-source reuse.
    """
    shared=a.get('sharedThumbnail')
    if not p or not isinstance(shared,dict) or a.get('directImageReviewed') is not True: return False
    source_id=shared.get('sourceId')
    source=byid.get(source_id)
    if not source or source_id==key or shared.get('sourceIdentity')!=checkpoint_identity(source): return False
    if shared.get('sameProductConfirmed') is not True or not isinstance(shared.get('visualEvidence'),str) or not shared['visualEvidence'].strip(): return False
    if not p.get('brand') or not p.get('category') or p.get('brand')!=source.get('brand') or p['category']!=source.get('category'): return False
    if not p.get('name') or not namekey(p['name'],p) or namekey(p['name'],p)!=namekey(source.get('name'),source) or explicit_non_single_offer(p['name']) or explicit_non_single_offer(source.get('name')): return False
    image=c.get('image')
    if not image or (source.get('image') or photos.get(source_id))!=image or a.get('image')!=image: return False
    sa=approvals.get(source_id,{})
    if sa.get('identity')!=checkpoint_identity(source) or sa.get('image')!=image or sa.get('status') not in ('approved','visual_verified'): return False
    if not all(sa.get(flag) is True for flag in ('variantVerified','singleProductVerified','advertisingTextFreeVerified')) or not sa.get('visualEvidence') or not sa.get('reviewedAt'): return False
    if any(restricted(x) for x in (sa,a,c,policy.get(p['brand'],{}),candidates.get(source_id,{}))): return False
    # A third distinct owner means the duplicate is not an exact reviewed pair.
    owners={k for k,v in byid.items() if v.get('image')==image}|{k for k,v in photos.items() if v==image}
    digest=c.get('sha256')
    owners|={k for k,v in candidates.items() if v.get('image')==image or (digest and v.get('sha256')==digest)}
    return owners<={key,source_id}

def prepare(rows, photos, candidates, approvals, policy=None, bundled=None):
    policy=policy or {}; bundled=bundled or {}
    if len({str(p['id']) for p in rows}) != len(rows):
        raise ValueError('duplicate effective product IDs')
    result=dict(photos)
    byid={str(p['id']):p for p in rows}
    urls={p.get('image') for p in rows if p.get('image')} | set(photos.values())
    hashes=Counter(v.get('sha256') for v in candidates.values() if v.get('sha256'))
    candidate_urls=Counter(v.get('image') for v in candidates.values() if v.get('image'))
    reasons={}
    ready=[]
    # Diagnose every collected candidate, including those with no review record yet.
    review_ids={k for k,v in candidates.items() if v.get('status')=='review_required'}
    for key in sorted(review_ids | set(approvals)):
        a=approvals.get(key,{})
        p=byid.get(key); c=candidates.get(key,{})
        bad=[]
        if not a: bad.append('approval_evidence_missing')
        if not p or c.get('identity')!=checkpoint_identity(p) or (a and a.get('identity')!=checkpoint_identity(p)):
            bad.append('identity_changed')
        if c.get('status')!='review_required' or a.get('status') not in ('approved','visual_verified'):
            bad.append('visual_identity_unverified')
        image=c.get('image'); digest=c.get('sha256')
        # Direct review means the reviewer actually opened the exact image URL,
        # identified this product and confirmed it renders. Not a search snippet.
        direct=(a.get('directImageReviewed') is True and a.get('image')==image
                and isinstance(a.get('visualEvidence'),str) and bool(a['visualEvidence'].strip())
                and bool(a.get('reviewedAt')) and a.get('variantVerified') is True
                and a.get('singleProductVerified') is True)
        if (a and a.get('image')!=image) or (a.get('sha256') and digest and a['sha256']!=digest) or (not direct and (a.get('sha256')!=digest or not re.fullmatch(r'[a-f0-9]{64}',str(digest or '')))):
            bad.append('binary_identity_unverified')
        try:
            if not image or not allowed(image,{host(image)}) or BAD.search(image):
                bad.append('invalid_image')
        except (ValueError,TypeError):
            bad.append('invalid_image')
        if image in urls or candidate_urls[image]>1 or hashes[digest]>1:
            if not shared_thumbnail_allowed(key,p,a,c,byid,photos,candidates,approvals,policy):
                bad.append('duplicate_image')
        # Explicit restrictions on this image or approval are never overridden.
        # A separately registered, independently licensed asset may be distinct
        # from the restricted brand-mall source, not merely a rehosted copy.
        cfg=policy.get((p or {}).get('brand'),{})
        brand_restricted=cfg.get('collectionAccessDenied') or restricted(cfg)
        independent=bool(p and independently_permitted_source(p,a,policy)
                         and c.get('page')==a.get('sourcePage') and image==a.get('image'))
        if (restricted(a) or restricted(c) or cfg.get('takedownRequested')
                or 'takedown' in str(cfg.get('rightsStatus') or '').lower()
                or (brand_restricted and not independent)):
            bad.append('source_reuse_restricted')
        # Reuse the exact bytes already decoded and hashed by the collector.
        if not direct and a.get('binaryHashVerified') is not True and not (c.get('decodedFormat') in ('JPEG','PNG','WEBP') and re.fullmatch(r'[a-f0-9]{64}',str(digest or ''))):
            bad.append('binaryHashVerified_missing')
        for flag in ('variantVerified','singleProductVerified'):
            if a.get(flag) is not True: bad.append(flag+'_missing')
        # A product label is allowed; added sales/event/advertising overlays are not.
        # Require a specific visual review of this exact image, not metadata or border color.
        if a.get('advertisingTextFreeVerified') is not True or not isinstance(a.get('advertisingTextEvidence') or a.get('visualEvidence'),str) or not (a.get('advertisingTextEvidence') or a.get('visualEvidence')).strip():
            bad.append('advertising_text_unverified_or_present')
        # Unknown reuse status is recorded separately, not a technical eligibility gate.
        # Explicit restrictions and takedowns above remain blocking; never infer a license.
        # Browser receipts are tied to the actual current candidate and collected digest.
        receipt=c.get('browserVerification') or {}
        receipt_ok=(receipt.get('status')=='verified' and receipt.get('image')==image and receipt.get('sha256')==digest and bool(receipt.get('checkedAt')) and isinstance(receipt.get('width'),int) and receipt['width']>0 and isinstance(receipt.get('height'),int) and receipt['height']>0)
        legacy_ok=((a.get('productionBrowserVerified') is True or a.get('previewBrowserVerified') is True) and isinstance(a.get('browserEvidence'),str) and bool(a['browserEvidence'].strip()))
        if not (direct or receipt_ok or legacy_ok):
            bad.append('browser_unverified')
        for field in ('visualEvidence','reviewedAt'):
            if not isinstance(a.get(field),str) or not a[field].strip(): bad.append(field+'_missing')
        # Capacity is not a photo eligibility criterion. The exact catalog
        # identity remains bound to the review; no product records are changed.
        # Preserve good images; allow exact-source visual defect or broken-source repair.
        if p and (p.get('image') or photos.get(key)) and not repair_needed(p,photos,bundled,c): bad.append('existing_photo_preserved')
        if bad:
            reasons[key]=bad
        else:
            result[key]=image
            ready.append(key)
    return result, {'ready':ready,'readyCount':len(ready),'candidateCount':sum(v.get('status')=='review_required' for v in candidates.values()),'approvalCount':len(approvals),'holds':reasons,'publicationPerformed':False,'reuseUnconfirmedReady':[k for k in ready if approvals[k].get('reuseBasis') not in ('license','permission','affiliate_asset','public_domain','documented_fair_use') or not approvals[k].get('rightsEvidence')]}

if __name__=='__main__':
    a=argparse.ArgumentParser()
    for k in ('effective','photos','candidates','approvals','out'): a.add_argument('--'+k,required=True)
    a.add_argument('--policy',required=True)
    a.add_argument('--bundled',required=True)
    args=a.parse_args()
    out=Path(args.out).resolve()
    # Always stage outside the checkout; no write to the production map.
    repo=Path(__file__).resolve().parents[2]
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repository')
    inputs=[Path(getattr(args,k)).resolve() for k in ('effective','photos','candidates','approvals','policy','bundled')]
    if any(x==out or out in x.parents for x in inputs): raise SystemExit('staging cannot overlap inputs')
    photos,report=prepare(*(read(x) for x in inputs))
    atomic(out/'officialProductPhotos.proposed.json',photos)
    atomic(out/'publication-report.json',report)
