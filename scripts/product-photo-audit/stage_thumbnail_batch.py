"""Produce an exact-ID photo-map and attribution proposal; no deployment."""
import argparse
from collections import Counter
from pathlib import Path
from collect_photos import read,atomic,checkpoint_identity,allowed,host,page_key,explicit_sku,reuse_reviewed_search_sources
from prepare_publication import (identifiable, review_status_ok, prepare, restricted, scoped_restricted_assets,
                                 removed, clean_thumbnail, asset_keys, SOURCE_BLOCKS)
from audit_existing_photos import repair_needed


def bind_review(row, review):
    """Reconcile a saved lookup ID only via the catalog's own unambiguous alias.
    Keep the exact reviewed official SKU, name, brand, volume and source. Do not
    rewrite pinned evidence or apply the old review to a different product."""
    key=str(row['id'])
    expected=checkpoint_identity(row)
    old=review.get('identity')
    if old==expected: return review
    if not isinstance(old,dict) or review.get('directImageReviewed') is not True: return None
    listing=row.get('listingUrl')
    official=row.get('officialUrl')
    if not official or not listing or review.get('sourcePage')!=official: return None
    # Enrichment with a second identical URL is not an identity change.
    if official==listing and old=={**expected,'officialUrl':None}:
        return {**review,'identity':expected}
    alias=row.get('photoLookupId')
    if (not alias or alias!=old.get('id') or not key.startswith('listed:') or not alias.startswith('lookup:')
        or row.get('sourceMarket') not in (None,'KR') or not row.get('volume')
        or old!={**expected,'id':alias,'listingUrl':None}):
        return None
    try:
        if (not allowed(official,{host(official)}) or not allowed(listing,{host(listing)})
            or not explicit_sku(official) or page_key(official)!=page_key(listing)):
            return None
    except (ValueError,TypeError): return None
    return {**review,'id':key,'identity':expected,'reviewedIdentitySourceId':alias}


def direct_photo_intake(rows,candidates,approvals,research,known_assets,removed_assets):
    result=dict(approvals)
    byid={str(p['id']):p for p in rows}
    aliases={}
    for p in rows:
        alias=p.get('photoLookupId')
        if alias and alias not in byid:
            aliases[alias]=p if alias not in aliases else None
    records=research.get('records',[]) if isinstance(research,dict) else []
    if not isinstance(records,list): records=[]
    choices={}
    for r in records:
        if not isinstance(r,dict): continue
        status=str(r.get('status',''))
        if removed(r): removed_assets.update(asset_keys(r))
        if (restricted(r) or status.startswith('restricted') or status in
            ('explicit_source_restriction','source_restricted','excluded_source_restriction','candidate_source_restricted')):
            known_assets.update(asset_keys(r))
        if status!='direct_photo_reviewed' or removed(r): continue
        original=str(r.get('id',''))
        p=byid.get(original) or aliases.get(original)
        if not p: continue
        k=str(p['id'])
        if k!=original and (original in approvals or original in candidates): continue
        prior=result.get(k)
        if prior and (removed(prior) or prior.get('reviewDisposition')=='catalog_scope_review' or
                      (review_status_ok(prior) and clean_thumbnail(prior) and identifiable(prior))):
            continue
        r=bind_review(p,r)
        if (not r or not clean_thumbnail(r) or
            not all(r.get(f) is True for f in ('directImageReviewed','productIdentityMatched','productIdentifiable'))):
            continue
        if not isinstance(r.get('visualEvidence'),str) or not r['visualEvidence'].strip(): continue
        image=r.get('image')
        try:
            if not isinstance(image,str) or not allowed(image,{host(image)}): continue
        except (ValueError,TypeError): continue
        if prior and prior.get('image')==image:
            if (prior.get('sha256') and r.get('sha256') and prior['sha256']!=r['sha256']): continue
            if prior.get('status')=='visual_rejected': continue
        # This is a visual review only. No invented licence, binary check or
        # assertion that a product had to be the sole item in the image.
        choices.setdefault(k,{})[(image,r.get('sha256'))]={
            **r,'status':'visual_verified','variantVerified':True}
    for k,variants in choices.items():
        if len(variants)==1: result[k]=next(iter(variants.values()))
    for k,a in list(result.items()):
        p=byid.get(k)
        if not p: continue
        a=bind_review(p,a)
        if not a: continue
        result[k]=a
        if (a.get('directImageReviewed') is not True or not review_status_ok(a) or
            a.get('variantVerified') is not True or not identifiable(a) or not clean_thumbnail(a) or
            not isinstance(a.get('visualEvidence'),str) or not a['visualEvidence'].strip() or removed(a)):
            continue
        image=a.get('image')
        try:
            if not image or not allowed(image,{host(image)}): continue
        except (ValueError,TypeError): continue
        if not a.get('sourcePage'):
            result[k]={**a,'sourcePage':image,'sourceName':a.get('sourceName') or host(image),
                       'directImageOnly':True}
        elif not a.get('sourceName'):
            try:
                if allowed(a['sourcePage'],{host(a['sourcePage'])}):
                    result[k]={**a,'sourceName':host(a['sourcePage'])}
            except (ValueError,TypeError): continue
    return result

def stage(rows,photos,sources,candidates,ledger,approvals,policy,bundled,research=None):
    candidates=dict(candidates)
    by_id={str(p['id']):p for p in rows}
    known_assets=scoped_restricted_assets(rows,candidates,approvals,policy,ledger)
    removed_assets=set()
    for group in (candidates,approvals,ledger.get('records',{}),policy.get('__retailer_products__',{})):
        for entry in group.values():
            if removed(entry):
                removed_assets.update(asset_keys(entry))
                for url in entry.get('image_urls',[]): removed_assets.update(asset_keys({'image':url}))
    approvals=direct_photo_intake(rows,candidates,approvals,research,known_assets,removed_assets)
    # Reconstruct transient collector source registrations from the pinned
    # evidence snapshot. Require a matching collected candidate and approval,
    # retain existing restrictions; intake alone never grants publication.
    if research:
        reviewed, ids = reuse_reviewed_search_sources(rows,policy,research,allow_existing=True)
        original = policy.get('__retailer_products__') or {}
        accepted = {}
        for k in ids:
            entry=reviewed['__retailer_products__'][k]
            c=candidates.get(k,{})
            a=approvals.get(k,{})
            if (c.get('status')!='review_required' or c.get('page')!=entry['page']
                or c.get('image') not in entry['image_urls'] or a.get('sourcePage')!=entry['page']
                or a.get('image')!=c.get('image') or not review_status_ok(a)
                or restricted(original.get(k,{}))):
                continue
            accepted[k]=entry
        if accepted:
            policy={**policy,'__retailer_products__':{**original,**accepted}}
    # Reuse earlier verified photo bytes only if identity remains exactly the same.
    # This never manufactures a visual, browser or reuse approval.
    for k,v in ledger.get('records',{}).items():
        p=by_id.get(k)
        if not p or v.get('binaryHashVerified') is not True or not v.get('visualEvidence') or not v.get('image'): continue
        if any(v.get(field)!=p.get(field) for field in ('id','brand','name','volume','listingUrl')): continue
        if k in candidates and (candidates[k].get('status')=='review_required' or removed(candidates[k])): continue
        previous=candidates.get(k,{})
        candidates[k]={**v,'status':'review_required','identity':checkpoint_identity(p)}
        if previous.get('photoHealth'): candidates[k]['photoHealth']=previous['photoHealth']
        if previous.get('photoVisualDefect'): candidates[k]['photoVisualDefect']=previous['photoVisualDefect']
    # A positive review may live on an exact collected candidate or ledger
    # record. A decoded file or an exact product page alone is never enough.
    for k,c in candidates.items():
        p=by_id.get(k)
        if not p or k in approvals or c.get('status')!='review_required': continue
        if c.get('identity')!=checkpoint_identity(p) or not c.get('page') or not c.get('image'): continue
        if (not clean_thumbnail(c) or not identifiable(c) or
            not (c.get('variantVerified') is True or c.get('productIdentityMatched') is True)
            or c.get('productIdentityMatched') is False or c.get('variantVerified') is False
            or not isinstance(c.get('visualEvidence'),str) or not c['visualEvidence'].strip()):
            continue
        try:
            name=c.get('sourceName') or host(c['page'])
        except (ValueError,TypeError): continue
        approvals[k]={**c,'status':'visual_verified','sourcePage':c['page'],'sourceName':name,'variantVerified':True}
    # A direct visual review needs no second collection of the same bytes.
    # A conflicting hash, takedown or a changed identity must survive intake.
    for k,a in approvals.items():
        p=by_id.get(k)
        if not p or a.get('directImageReviewed') is not True or a.get('identity')!=checkpoint_identity(p): continue
        if (not review_status_ok(a) or not a.get('image') or not a.get('sourcePage')
            or not clean_thumbnail(a) or not identifiable(a) or a.get('variantVerified') is not True
            or not isinstance(a.get('visualEvidence'),str) or not a['visualEvidence'].strip()
            or removed(a)):
            continue
        old=candidates.get(k,{})
        if old.get('identity') not in (None,a['identity']) or removed(old): continue
        if old.get('status')=='review_required' and old.get('image')==a['image']:
            continue
        if old.get('sha256') and a.get('sha256') and (
            (old['sha256']==a['sha256']) != (old.get('image')==a['image'])):
            continue
        candidates[k]={**a,'status':'review_required','page':a['sourcePage']}
        for field in ('photoHealth','photoVisualDefect'):
            if old.get(field): candidates[k][field]=old[field]
    approved={}
    rejected={}
    for k,a in approvals.items():
        c=candidates.get(k,{})
        p=by_id.get(k)
        source=a.get('sourcePage')
        original=c.get('page')
        try:
            direct_only=(a.get('directImageOnly') is True and a.get('directImageReviewed') is True
                         and source==a.get('image')==c.get('image'))
            if not p or not source or not original or not allowed(source,{host(source)}) or (not direct_only and page_key(source)!=page_key(original)):
                raise ValueError('source_page_mismatch')
            if not isinstance(a.get('sourceName'),str) or not a['sourceName'].strip(): raise ValueError('source_name_missing')
        except (ValueError,TypeError) as e:
            rejected[k]=[str(e)]
            continue
        approved[k]=a
    proposed,report=prepare(rows,photos,candidates,approved,policy,bundled,known_assets,
                            thumbnails=True,removed_assets=removed_assets)
    report['reviewedIdentitySources']={k:approved[k]['reviewedIdentitySourceId'] for k in report['ready']
                                       if approved[k].get('reviewedIdentitySourceId')}
    report['sourceWarnings']={k:report['sourceRightsDisposition'][k] for k in report['ready']
                              if report['sourceRightsDisposition'][k] in SOURCE_BLOCKS}
    result_sources=dict(sources)
    for k in report['ready']:
        a=approved[k]
        basis=a.get('reuseBasis')
        if (k in report['sourceWarnings'] or not a.get('rightsEvidence')
            or basis not in ('license','permission','affiliate_asset','public_domain','documented_fair_use')):
            basis='unverified'
        result_sources[k]={'image':proposed[k],'sourceName':a['sourceName'],'sourcePage':a['sourcePage'],'reuseBasis':basis}
    report['reuseUnconfirmedReady']=[k for k in report['ready'] if result_sources[k]['reuseBasis']=='unverified']
    for k,reasons in rejected.items():
        report['holds'][k]=sorted(set(report['holds'].get(k,[])+reasons))
    # Keep actionable, exact-ID review tasks even without an approval entry.
    report['reviewQueue']=[]
    lanes=Counter()
    for k,reasons in sorted(report['holds'].items()):
        c=candidates.get(k,{})
        if c.get('status')!='review_required': continue
        p=by_id.get(k)
        a=approvals.get(k,{})
        tasks=[]
        if 'takedown' in reasons: tasks.append('respect_removal')
        if 'clean_photo_unverified' in reasons: tasks.append('check_no_model_or_added_advertising')
        if any(x in reasons for x in ('visual_identity_unverified','variantVerified_missing','singleProductVerified_missing','visualEvidence_missing')):
            tasks.append('visually_check_exact_product_packaging')
        if any(x in reasons for x in ('binaryHashVerified_missing','binary_identity_unverified','duplicate_image','invalid_image')):
            tasks.append('reconcile_verified_binary_and_image_identity')
        if 'browser_unverified' in reasons: tasks.append('verify_actual_browser_loading')
        if 'identity_changed' in reasons or 'source_page_mismatch' in reasons: tasks.append('reconcile_current_catalog_identity_and_source')
        if not tasks: tasks.append('review_remaining_gate_evidence')
        # Prioritize actions that can actually finish a missing/confirmed defective photo.
        # This is a worklist only: the existing prepare() gate still decides readiness.
        exact_review=(p and a.get('identity')==checkpoint_identity(p) and a.get('image')==c.get('image')
                      and a.get('sourcePage')==c.get('page') and a.get('directImageReviewed') is True
                      and isinstance(a.get('visualEvidence'),str) and a['visualEvidence'].strip()
                      and a.get('reviewedAt'))
        disposition=a.get('reviewDisposition') if exact_review and a.get('status')=='visual_rejected' else None
        if not p or {'identity_changed','source_page_mismatch'}&set(reasons):
            lane='reconcile_identity'
        elif 'takedown' in reasons:
            lane='takedown'
        elif disposition=='catalog_scope_review':
            lane='catalog_scope_review'
        elif p.get('image') or photos.get(k):
            lane='review_image_once' if repair_needed(p,photos,bundled,c) else 'existing_photo_preserved'
        elif disposition=='alternate_photo':
            lane='alternate_photo'
        elif 'duplicate_image' in reasons or 'invalid_image' in reasons:
            lane='technical_review'
        else:
            lane='review_image_once'
        # Review the actual image once for identity, composition and rendering.
        next_action={
            'review_image_once':'verify_identifiable_product_without_model_or_advertising',
            'takedown':'respect_removal',
            'catalog_scope_review':'handoff_verified_packaging_scope_issue',
            'alternate_photo':'find_clean_same_product_representative_image',
            'reconcile_identity':'reconcile_current_id_and_source_before_review',
            'technical_review':'resolve_invalid_or_conflicting_image_before_review',
            'existing_photo_preserved':'skip_healthy_existing_photo',
        }[lane]
        lanes[lane]+=1
        report['reviewQueue'].append({'id':k,'identity':c.get('identity',{}),'page':c.get('page'),'image':c.get('image'),'sha256':c.get('sha256'),'reasons':reasons,'tasks':tasks,'sourceRightsDisposition':report['sourceRightsDisposition'].get(k),'lane':lane,'nextAction':next_action,'publicationAllowed':False})
    priority={'review_image_once':0,'alternate_photo':1,'takedown':7,'catalog_scope_review':3,'reconcile_identity':4,'technical_review':5,'existing_photo_preserved':6}
    def review_priority(row):
        p=by_id.get(row['id'],{})
        return (priority[row['lane']],0 if p and repair_needed(p,photos,bundled,candidates.get(row['id'],{})) else 1,
                1 if p.get('category')=='sunscreen' else 0,row['id'])
    report['reviewQueue'].sort(key=review_priority)
    report['reviewTriage']={'version':'photo-review-triage-v2','readyProposalCount':report['readyCount'],
        'laneCounts':dict(lanes),'publishedCount':0,'publicationPerformed':False,
        'immediateReviewIds':[x['id'] for x in report['reviewQueue'] if x['lane']=='review_image_once']}
    report['unreviewedCandidates']=sum(v.get('status')=='review_required' and k not in approvals for k,v in candidates.items())
    return proposed,result_sources,report

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for k in ('effective','photos','sources','candidates','ledger','approvals','policy','bundled','out'):
        parser.add_argument('--'+k,required=True)
    parser.add_argument('--research')
    args=parser.parse_args()
    out=Path(args.out).resolve()
    repo=Path(__file__).resolve().parents[2]
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside checkout')
    maps=stage(*(read(Path(getattr(args,k))) for k in ('effective','photos','sources','candidates','ledger','approvals','policy','bundled')),research=read(Path(args.research),{}) if args.research else None)
    for name,value in zip(('officialProductPhotos.json','productPhotoSources.json','publication-report.json'),maps):
        atomic(out/name,value)
