"""Produce an exact-ID photo-map and attribution proposal; no deployment."""
import argparse
from collections import Counter
from pathlib import Path
from collect_photos import read,atomic,checkpoint_identity,allowed,host,page_key,reuse_reviewed_search_sources
from prepare_publication import identifiable, review_status_ok, prepare, independently_permitted_source, restricted, scoped_restricted_assets, source_rights_disposition, SOURCE_BLOCKS, asset_keys
from audit_existing_photos import repair_needed

def direct_photo_intake(rows,candidates,approvals,research,known_assets):
    """One direct visual review is sufficient; a separate store/SKU page
    and a second collection are not prerequisites for a photo proposal."""
    result=dict(approvals)
    byid={str(p['id']):p for p in rows}
    records=research.get('records',[]) if isinstance(research,dict) else []
    if not isinstance(records,list): records=[]
    # Remember explicit restrictions even when another search row has a new URL
    # query or describes the same asset with a different product ID.
    for r in records:
        if not isinstance(r,dict): continue
        status=str(r.get('status',''))
        if (restricted(r) or status.startswith('restricted') or status in
            ('explicit_source_restriction','source_restricted','excluded_source_restriction','candidate_source_restricted')):
            known_assets.update(asset_keys(r))
    choices={}
    for r in records:
        if not isinstance(r,dict) or r.get('status')!='direct_photo_reviewed': continue
        k=str(r.get('id','')); p=byid.get(k)
        if not p or r.get('identity')!=checkpoint_identity(p): continue
        if (restricted(r) or r.get('restriction') or asset_keys(r)&known_assets or
            not all(r.get(f) is True for f in ('directImageReviewed','productIdentityMatched','productIdentifiable','photoSuitabilityVerified'))):
            continue
        if not isinstance(r.get('visualEvidence'),str) or not r['visualEvidence'].strip() or not r.get('reviewedAt'): continue
        image=r.get('image')
        try:
            if not isinstance(image,str) or not allowed(image,{host(image)}): continue
        except (ValueError,TypeError): continue
        # Preserve any established approval, explicit prohibition or removal.
        if k in result: continue
        choices.setdefault(k,{})[image]={
            **r,'status':'visual_verified','variantVerified':True,'singleProductVerified':True}
    for k,variants in choices.items():
        if len(variants)==1: result[k]=next(iter(variants.values()))
    for k,a in list(result.items()):
        p=byid.get(k)
        if (not p or a.get('identity')!=checkpoint_identity(p) or
            a.get('directImageReviewed') is not True or not review_status_ok(a) or
            a.get('variantVerified') is not True or not identifiable(a) or
            not isinstance(a.get('visualEvidence'),str) or not a['visualEvidence'].strip() or
            not a.get('reviewedAt') or restricted(a) or asset_keys(a)&known_assets):
            continue
        image=a.get('image')
        try:
            if not image or not allowed(image,{host(image)}): continue
        except (ValueError,TypeError): continue
        # The already opened original is a truthful technical reference.
        # Never invent a product detail page, retailer or reuse licence.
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
    approvals=direct_photo_intake(rows,candidates,approvals,research,known_assets)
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
        if k in candidates and candidates[k].get('status')=='review_required': continue
        previous=candidates.get(k,{})
        candidates[k]={**v,'status':'review_required','identity':checkpoint_identity(p)}
        if previous.get('photoHealth'): candidates[k]['photoHealth']=previous['photoHealth']
        if previous.get('photoVisualDefect'): candidates[k]['photoVisualDefect']=previous['photoVisualDefect']
    # A direct image review is itself a candidate, without requiring a second
    # automated collection of the same bytes. Keep any previous defect evidence.
    for k,a in approvals.items():
        p=by_id.get(k)
        if not p or a.get('directImageReviewed') is not True or a.get('identity')!=checkpoint_identity(p): continue
        if not review_status_ok(a) or not a.get('image') or not a.get('sourcePage'): continue
        old=candidates.get(k,{})
        if old.get('identity') not in (None,a['identity']): continue
        if old.get('status')=='review_required':
            if old.get('image')==a['image']:
                # Preserve collected bytes; prepare rejects conflicting same-URL hashes.
                continue
            # Same-page alternate, or separately registered and independently
            # permitted exact-product photo. A new URL alone proves nothing.
            try:
                same_page=bool(old.get('page') and page_key(old['page'])==page_key(a['sourcePage']))
            except (ValueError,TypeError):
                continue
            if old.get('takedownRequested') or 'takedown' in str(old.get('rightsStatus') or '').lower(): continue
            independent=not same_page and independently_permitted_source(p,a,policy,known_assets)
            # A genuinely different, directly reviewed photo can replace a held
            # asset without finding a second shop page. Never simply rehost the
            # same known restricted URL/hash, or override a takedown.
            if (not independent and a.get('directImageReviewed') is True
                and a.get('differentPhotoVerified') is True
                and not (asset_keys(a)&asset_keys(old))
                and source_rights_disposition(p,a,{},policy,known_assets) not in SOURCE_BLOCKS):
                independent=True
            # For an unrestricted direct review, one source suffices, even when the prior candidate came from another page.
            # Known restricted assets still need a specifically permitted alternative, not just a different URL.
            # A source change cannot erase known rights records of the old image.
            if source_rights_disposition(p,{},old,policy,known_assets) in SOURCE_BLOCKS and not independent: continue
            if restricted(a): continue
            if independent and old.get('sha256') and old.get('sha256')==a.get('sha256'): continue
            if not (a.get('variantVerified') is True and identifiable(a)
                    and isinstance(a.get('visualEvidence'),str) and a['visualEvidence'].strip()
                    and a.get('reviewedAt')): continue
        elif old.get('sha256') and a.get('sha256') and old['sha256']!=a['sha256']:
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
    proposed,report=prepare(rows,photos,candidates,approved,policy,bundled,known_assets)
    result_sources=dict(sources)
    for k in report['ready']:
        a=approved[k]
        result_sources[k]={'image':proposed[k],'sourceName':a['sourceName'],'sourcePage':a['sourcePage'],'reuseBasis':a.get('reuseBasis') if a.get('reuseBasis') in ('license','permission','affiliate_asset','public_domain','documented_fair_use') and a.get('rightsEvidence') else 'unverified'}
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
        if 'source_reuse_restricted' in reasons:
            tasks.append('find_permitted_alternative_or_obtain_specific_permission')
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
        elif disposition=='catalog_scope_review':
            lane='catalog_scope_review'
        elif p.get('image') or photos.get(k):
            lane='review_image_once' if repair_needed(p,photos,bundled,c) and 'source_reuse_restricted' not in reasons else 'existing_photo_preserved'
            if repair_needed(p,photos,bundled,c) and 'source_reuse_restricted' in reasons: lane='permitted_source_alternative'
        elif 'source_reuse_restricted' in reasons:
            lane='permitted_source_alternative'
        elif disposition=='alternate_photo':
            lane='alternate_photo'
        elif 'duplicate_image' in reasons or 'invalid_image' in reasons:
            lane='technical_review'
        else:
            lane='review_image_once'
        # Viewing the exact candidate once supplies the visual, ad-free and
        # browser-render evidence under the existing direct-review contract.
        next_action={
            'review_image_once':'open_exact_image_once_and_record_identity_and_identifiability_or_reject',
            'permitted_source_alternative':'find_independently_permitted_exact_product_source',
            'catalog_scope_review':'handoff_verified_packaging_scope_issue',
            'alternate_photo':'find_clean_same_product_representative_image',
            'reconcile_identity':'reconcile_current_id_and_source_before_review',
            'technical_review':'resolve_invalid_or_conflicting_image_before_review',
            'existing_photo_preserved':'skip_healthy_existing_photo',
        }[lane]
        lanes[lane]+=1
        report['reviewQueue'].append({'id':k,'identity':c.get('identity',{}),'page':c.get('page'),'image':c.get('image'),'sha256':c.get('sha256'),'reasons':reasons,'tasks':tasks,'sourceRightsDisposition':report['sourceRightsDisposition'].get(k),'lane':lane,'nextAction':next_action,'publicationAllowed':False})
    priority={'review_image_once':0,'alternate_photo':1,'permitted_source_alternative':2,'catalog_scope_review':3,'reconcile_identity':4,'technical_review':5,'existing_photo_preserved':6}
    def review_priority(row):
        p=by_id.get(row['id'],{})
        return (priority[row['lane']],0 if p and repair_needed(p,photos,bundled,candidates.get(row['id'],{})) else 1,
                1 if p.get('category')=='sunscreen' else 0,row['id'])
    report['reviewQueue'].sort(key=review_priority)
    report['reviewTriage']={'version':'photo-review-triage-v1','readyProposalCount':report['readyCount'],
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
