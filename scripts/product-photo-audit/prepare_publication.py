"""Stage only explicitly reviewed photo additions; never mutate catalog or deploy."""
import argparse, re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit, unquote
from collect_photos import read, atomic, allowed, host, checkpoint_identity, BAD, retailer_config, namekey, explicit_non_single_offer
from audit_existing_photos import repair_needed

RESTRICTION_MARKERS=('prior_permission','explicit_unauthorized','restricts_off_service','prohibited','takedown','restricted_commercial_reuse','restricted_source_no_permission')

def restricted(record):
    return (record.get('takedownRequested') or record.get('reuseProhibited') or record.get('collectionAccessDenied')
            or any(x in str(record.get('rightsStatus') or '').lower() for x in RESTRICTION_MARKERS))

def identifiable(record):
    """An explicit review may identify the target even in a non-solo photo.
    Legacy single-product verification is sufficient unless explicitly contradicted."""
    flag=record.get('productIdentifiable')
    return flag is True or (flag is None and record.get('singleProductVerified') is True)

def review_status_ok(record):
    if record.get('status') in ('approved','visual_verified'):
        return True
    # Reassess past aesthetic-only rejections without inventing identity or
    # visual evidence. Scope or identity rejections still require new review.
    return (record.get('status')=='visual_rejected'
            and record.get('reviewDisposition')=='alternate_photo'
            and record.get('directImageReviewed') is True
            and record.get('variantVerified') is True and identifiable(record)
            and isinstance(record.get('visualEvidence'),str) and bool(record['visualEvidence'].strip())
            and bool(record.get('reviewedAt')))

def domain_key(value):
    return str(value or '').lower().removeprefix('www.').removeprefix('m.')

def host_in_scope(url,domains):
    try:
        h=domain_key(host(url or ''))
        return bool(h) and any(h==d or h.endswith('.'+d) for d in domains if d)
    except (TypeError, ValueError):
        return False

def asset_keys(record):
    """An exact URL/path alias or matching decoded-file SHA is a known asset,
    regardless of a changed query, CDN link, product ID or storefront URL."""
    keys=set()
    image=record.get('image')
    if isinstance(image,str):
        try:
            u=urlsplit(image)
            if u.scheme in ('http','https') and u.hostname and u.path:
                keys.add(('url',domain_key(u.hostname),unquote(u.path)))
        except ValueError:
            pass
    digest=record.get('sha256')
    if isinstance(digest,str) and re.fullmatch(r'[a-f0-9]{64}',digest):
        keys.add(('sha256',digest))
    return keys

def mall_scope(p,cfg,page,image):
    """Brand-mall terms apply to that mall's content, not every photo of the
    brand. Shared CDN domains are scoped by the reviewed path when supplied."""
    domains={domain_key(h) for h in cfg.get('page_hosts',[])}
    for u in (cfg.get('termsUrl'),cfg.get('officialSource')):
        if u:
            try: domains.add(domain_key(host(u)))
            except (TypeError,ValueError): pass
    if host_in_scope(page,domains) or host_in_scope(image,domains): return True
    prefixes=cfg.get('image_path_prefixes',{}) or {}
    try:
        h=domain_key(host(image or '')); path=unquote(urlsplit(image or '').path)
        for scope,paths in prefixes.items():
            if h==domain_key(scope) and any(path.startswith(prefix) for prefix in paths):
                return True
    except (TypeError,ValueError):
        pass
    # A bare CDN host may belong to many merchants. Without a path/independent
    # source record, do not use it to assert either provenance or permission.
    return False

def ambiguous_image_host(cfg,image):
    """An unscoped image host is ambiguous, not proof of restricted ownership.
    A reviewed path mapping on a shared CDN avoids a whole-CDN veto."""
    try:
        h=domain_key(host(image or ''))
        hosts={domain_key(x) for x in cfg.get('image_hosts',[])}
        scoped={domain_key(x) for x in (cfg.get('image_path_prefixes') or {})}
        return h in hosts and h not in scoped
    except (TypeError,ValueError):
        return True

def scoped_restricted_assets(rows,candidates,approvals,policy,ledger=None):
    byid={str(p['id']):p for p in rows}
    keys=set()
    def remember(key,record):
        if not isinstance(record,dict): return
        p=byid.get(str(key),{})
        cfg=policy.get(p.get('brand') or record.get('brand'),{}) or {}
        page=record.get('sourcePage') or record.get('page')
        if restricted(record) or (restricted(cfg) and mall_scope(p,cfg,page,record.get('image'))):
            keys.update(asset_keys(record))
    for group in (candidates,approvals,(ledger or {}).get('records',{})):
        for key,record in group.items(): remember(key,record)
    for e in (policy.get('__retailer_products__') or {}).values():
        if isinstance(e,dict) and restricted(e):
            for image in e.get('image_urls',[]): keys.update(asset_keys({'image':image}))
    for cfg in policy.values():
        if not isinstance(cfg,dict): continue
        for record in cfg.get('sourceRightsReview',[]):
            if isinstance(record,dict) and restricted(record):
                keys.update(asset_keys(record))
    return keys

def independent_source_basis(p,a,policy,known_assets=None):
    """Use the exact reviewed third-party source record. A new host alone is
    never independent. Permit a documented independent capture with unknown
    onward reuse status for *technical* review, or an affirmative asset grant.
    Preserve known restrictions; never infer rights from a public URL."""
    if not p or restricted(a) or (asset_keys(a)&(known_assets or set())):
        return None
    e=retailer_config(p,policy)
    if not e or restricted(e) or a.get('sourcePage')!=e['page'] or a.get('image') not in e['image_urls']:
        return None
    cfg=policy.get(p.get('brand')) or {}
    if cfg.get('takedownRequested') or 'takedown' in str(cfg.get('rightsStatus') or '').lower():
        return None
    if mall_scope(p,cfg,e['page'],a.get('image')) or ambiguous_image_host(cfg,a.get('image')):
        return None
    # Exact-source permission is sufficient (do not demand a second document).
    if a.get('reuseBasis') in ('license','permission','affiliate_asset','public_domain') and isinstance(a.get('rightsEvidence'),str) and a['rightsEvidence'].strip():
        return 'independent_source_permitted'
    # Provenance and copyright permission are separate facts. An independently
    # captured product image is not the restricted mall asset; when reuse has
    # not been established, keep that uncertainty in publication metadata.
    if e.get('assetOrigin')=='independent_capture' and isinstance(e.get('assetOriginEvidence'),str) and e['assetOriginEvidence'].strip():
        if isinstance(a.get('independentImageEvidence'),str) and a['independentImageEvidence'].strip():
            return 'independent_source_reuse_unconfirmed'
    # A registered, directly reviewed distinct merchant asset may be
    # technically eligible without a second independent-capture affidavit.
    # Require the actual decoded digest for comparison with known restricted
    # assets; this is not proof of an onward copyright licence.
    if (e.get('assetOrigin') in (None,'unknown','independent_capture')
            and a.get('directImageReviewed') is True
            and re.fullmatch(r'[a-f0-9]{64}',str(a.get('sha256') or ''))
            and a.get('variantVerified') is True
            and identifiable(a)
            and isinstance(a.get('visualEvidence'),str) and a['visualEvidence'].strip()
            and a.get('reviewedAt')):
        return 'registered_source_reuse_unconfirmed'
    return None

def independently_permitted_source(p,a,policy,known_assets=None):
    return bool(independent_source_basis(p,a,policy,known_assets))

def source_rights_disposition(p,a,c,policy,known_assets=None):
    cfg=policy.get((p or {}).get('brand'),{}) or {}
    page=c.get('page') or a.get('sourcePage')
    image=c.get('image') or a.get('image')
    if cfg.get('takedownRequested') or 'takedown' in str(cfg.get('rightsStatus') or '').lower():
        return 'takedown'
    if restricted(a) or restricted(c):
        return 'explicit_asset_restriction'
    if restricted(cfg) and mall_scope(p or {},cfg,page,image):
        return 'restricted_mall_source'
    if (asset_keys(a)|asset_keys(c)) & (known_assets or set()):
        return 'known_restricted_asset'
    # A selected retailer's own explicit restrictions apply even where the
    # manufacturer also has a restriction.
    e=(policy.get('__retailer_products__') or {}).get(str((p or {}).get('id')))
    if isinstance(e,dict) and restricted(e) and page==e.get('page') and image in e.get('image_urls',[]):
        return 'explicit_asset_restriction'
    if restricted(cfg):
        basis=independent_source_basis(p,a,policy,known_assets)
        if basis and (not c.get('page') or c['page']==a.get('sourcePage')) and image==a.get('image'):
            return basis
        # A known manufacturer-mall restriction is not a blanket restriction
        # on every other site's product images. An exact, manually opened
        # external catalog page and direct product-image review may be staged
        # with unresolved onward rights; this is NOT a permission finding.
        # Unknown scope and known/ambiguous mall assets remain blocked.
        has_scope=bool(cfg.get('page_hosts') or cfg.get('termsUrl') or cfg.get('officialSource'))
        try:
            direct_external=(has_scope and page==a.get('sourcePage') and image==a.get('image')
                and bool(page) and allowed(page,{host(page)}) and bool(host(page))
                and bool(image) and allowed(image,{host(image)}) and bool(host(image))
                and not ambiguous_image_host(cfg,image)
                and a.get('directImageReviewed') is True
                and review_status_ok(a)
                and isinstance(a.get('sourceName'),str) and a['sourceName'].strip()
                and isinstance(a.get('visualEvidence'),str) and a['visualEvidence'].strip()
                and a.get('reviewedAt') and a.get('variantVerified') is True
                and identifiable(a)
                and not (isinstance(e,dict) and e.get('assetOrigin')=='copied'))
        except (ValueError,TypeError):
            direct_external=False
        if direct_external:
            return 'direct_external_source_reuse_unconfirmed'
        return 'source_origin_unresolved'
    return 'no_known_selected_source_restriction'

SOURCE_BLOCKS={'takedown','explicit_asset_restriction','known_restricted_asset','restricted_mall_source','source_origin_unresolved'}

def shared_thumbnail_allowed(key,p,a,c,byid,photos,candidates,approvals,policy,known_assets):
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
    if sa.get('identity')!=checkpoint_identity(source) or sa.get('image')!=image or not review_status_ok(sa): return False
    if not (sa.get('variantVerified') is True and identifiable(sa)) or not sa.get('visualEvidence') or not sa.get('reviewedAt'): return False
    if source_rights_disposition(p,a,c,policy,known_assets) in SOURCE_BLOCKS: return False
    if source_rights_disposition(source,sa,candidates.get(source_id,{}),policy,known_assets) in SOURCE_BLOCKS: return False
    # A third distinct owner means the duplicate is not an exact reviewed pair.
    owners={k for k,v in byid.items() if v.get('image')==image}|{k for k,v in photos.items() if v==image}
    digest=c.get('sha256')
    owners|={k for k,v in candidates.items() if v.get('image')==image or (digest and v.get('sha256')==digest)}
    return owners<={key,source_id}

def removed(record):
    return bool(record.get('takedownRequested') or 'takedown' in str(record.get('rightsStatus') or '').lower()
                or str(record.get('status') or '').startswith('takedown'))


def unsuitable_photo(record):
    flags=('modelPresent','hasModel','advertisingTextPresent','hasAdvertisingText','addedAdvertising',
           'containsModel','containsAdvertisingText','promotionalOverlay')
    visual=record.get('visualReview') or {}
    return (any(record.get(k) is True for k in flags) or
            (visual.get('image')==record.get('image') and visual.get('status') in
             ('added_advertising_overlay','model_present','advertising_text_present')))


def clean_thumbnail(record):
    """Affirmative visual evidence only. Printed packaging labels are allowed."""
    fields=('photoSuitabilityVerified','advertisingTextFreeVerified','modelFreeVerified',
            'noAddedAdvertisingVerified','noModelVerified')
    if unsuitable_photo(record) or any(record.get(k) is False for k in fields):
        return False
    ad_free=record.get('advertisingTextFreeVerified') is True or record.get('noAddedAdvertisingVerified') is True
    model_free=record.get('modelFreeVerified') is True or record.get('noModelVerified') is True
    # Legacy reviews used the single-product + ad-free pair under the original
    # packaging-only review protocol. Unreviewed single-product matches fail.
    return (record.get('photoSuitabilityVerified') is True or
            (ad_free and (model_free or record.get('singleProductVerified') is True)))


def prepare(rows, photos, candidates, approvals, policy=None, bundled=None, known_assets=None,
            *, thumbnails=False, removed_assets=None):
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
    source_review={}
    two_checks={}
    known_assets=set(known_assets or ()) | scoped_restricted_assets(rows,candidates,approvals,policy)
    # Diagnose every collected candidate, including those with no review record yet.
    review_ids={k for k,v in candidates.items() if v.get('status')=='review_required'}
    for key in sorted(review_ids | set(approvals)):
        a=approvals.get(key,{})
        p=byid.get(key); c=candidates.get(key,{})
        bad=[]
        if not a: bad.append('approval_evidence_missing')
        if not p or c.get('identity')!=checkpoint_identity(p) or (a and a.get('identity')!=checkpoint_identity(p)):
            bad.append('identity_changed')
        if (c.get('status')!='review_required' or not review_status_ok(a)
            or (thumbnails and a.get('productIdentityMatched') is False)):
            bad.append('visual_identity_unverified')
        image=c.get('image'); digest=c.get('sha256')
        # Direct review means the reviewer actually opened the exact image URL,
        # identified this product and confirmed it renders. Not a search snippet.
        direct=(a.get('directImageReviewed') is True and a.get('image')==image
                and isinstance(a.get('visualEvidence'),str) and bool(a['visualEvidence'].strip())
                and (thumbnails or bool(a.get('reviewedAt'))) and a.get('variantVerified') is True
                and identifiable(a))
        if (a and a.get('image')!=image) or (a.get('sha256') and digest and a['sha256']!=digest) or (not direct and (a.get('sha256')!=digest or not re.fullmatch(r'[a-f0-9]{64}',str(digest or '')))):
            bad.append('binary_identity_unverified')
        try:
            if not image or not allowed(image,{host(image)}) or BAD.search(image):
                bad.append('invalid_image')
        except (ValueError,TypeError):
            bad.append('invalid_image')
        if image in urls or candidate_urls[image]>1 or hashes[digest]>1:
            if not shared_thumbnail_allowed(key,p,a,c,byid,photos,candidates,approvals,policy,known_assets):
                bad.append('duplicate_image')
        disposition=source_rights_disposition(p,a,c,policy,known_assets)
        source_review[key]=disposition
        if thumbnails:
            # Preserve actual source findings in the report. Publication and
            # removal decisions are distinct from the collection access policy.
            retailer=(policy.get('__retailer_products__') or {}).get(key,{})
            if (disposition=='takedown' or removed(a) or removed(c)
                or (removed(retailer) and image in retailer.get('image_urls',[]))
                or (asset_keys(a)|asset_keys(c)) & (removed_assets or set())):
                bad.append('takedown')
            # An unknown reuse basis is not an explicit restriction. Preserve
            # verified source-specific restrictions for thumbnail staging too.
            if disposition in ('explicit_asset_restriction','known_restricted_asset','restricted_mall_source'):
                bad.append('source_reuse_restricted')
            if not clean_thumbnail(a) or unsuitable_photo(c):
                bad.append('clean_photo_unverified')
        elif disposition in SOURCE_BLOCKS:
            bad.append('source_reuse_restricted')
        # Reuse the exact bytes already decoded and hashed by the collector.
        if not direct and a.get('binaryHashVerified') is not True and not (c.get('decodedFormat') in ('JPEG','PNG','WEBP') and re.fullmatch(r'[a-f0-9]{64}',str(digest or ''))):
            bad.append('binaryHashVerified_missing')
        if a.get('variantVerified') is not True: bad.append('variantVerified_missing')
        if not identifiable(a): bad.append('singleProductVerified_missing')
        # Browser receipts are tied to the actual current candidate and collected digest.
        receipt=c.get('browserVerification') or {}
        receipt_ok=(receipt.get('status')=='verified' and receipt.get('image')==image and receipt.get('sha256')==digest and bool(receipt.get('checkedAt')) and isinstance(receipt.get('width'),int) and receipt['width']>0 and isinstance(receipt.get('height'),int) and receipt['height']>0)
        legacy_ok=((a.get('productionBrowserVerified') is True or a.get('previewBrowserVerified') is True) and isinstance(a.get('browserEvidence'),str) and bool(a['browserEvidence'].strip()))
        decoded=(thumbnails and re.fullmatch(r'[a-f0-9]{64}',str(digest or '')) and
                 (c.get('decodedFormat') in ('JPEG','PNG','WEBP') or c.get('binaryHashVerified') is True
                  or (a.get('binaryHashVerified') is True and a.get('sha256')==digest)))
        if not (direct or receipt_ok or legacy_ok or decoded):
            bad.append('browser_unverified')
        for field in (('visualEvidence',) if thumbnails else ('visualEvidence','reviewedAt')):
            if not isinstance(a.get(field),str) or not a[field].strip(): bad.append(field+'_missing')
        # Capacity is not a photo eligibility criterion. The exact catalog
        # identity remains bound to the review; no product records are changed.
        # Preserve good images; allow exact-source visual defect or broken-source repair.
        if p and (p.get('image') or photos.get(key)) and not repair_needed(p,photos,bundled,c): bad.append('existing_photo_preserved')
        # The two product-facing checks reflect actual evidence. Broken images
        # cannot be visually identified; source/safety constraints stay separate.
        groups={
            'sameProduct': {'identity_changed','visual_identity_unverified','variantVerified_missing','approval_evidence_missing','binary_identity_unverified','duplicate_image'},
            'identifiable': {'visual_identity_unverified','singleProductVerified_missing','visualEvidence_missing','reviewedAt_missing','approval_evidence_missing','binary_identity_unverified','invalid_image','binaryHashVerified_missing','browser_unverified'},
        }
        if thumbnails:
            groups['cleanPhoto']={'clean_photo_unverified'}
        checks={name:not bool(set(bad)&group) for name,group in groups.items()}
        two_checks[key]={'checks':checks,'technicalPass':all(checks.values()),'sourceDisposition':disposition,
                          'otherBlocks':[reason for reason in bad if not any(reason in group for group in groups.values())]}
        if bad:
            reasons[key]=bad
        else:
            result[key]=image
            ready.append(key)
    return result, {'ready':ready,'readyCount':len(ready),'candidateCount':sum(v.get('status')=='review_required' for v in candidates.values()),'approvalCount':len(approvals),'holds':reasons,'sourceRightsDisposition':source_review,'sourceRightsCounts':dict(Counter(source_review.values())),'twoChecks':two_checks,'twoCheckPassCount':sum(x['technicalPass'] for x in two_checks.values()),'publicationPerformed':False,'reuseUnconfirmedReady':[k for k in ready if approvals[k].get('reuseBasis') not in ('license','permission','affiliate_asset','public_domain','documented_fair_use') or not approvals[k].get('rightsEvidence')]}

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
