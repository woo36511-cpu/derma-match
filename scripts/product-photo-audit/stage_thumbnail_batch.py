"""Produce an exact-ID photo-map and attribution proposal; no deployment."""
import argparse
from pathlib import Path
from collect_photos import read,atomic,checkpoint_identity,allowed,host,page_key
from prepare_publication import prepare, independently_permitted_source, restricted

def stage(rows,photos,sources,candidates,ledger,approvals,policy,bundled):
    candidates=dict(candidates)
    by_id={str(p['id']):p for p in rows}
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
        if a.get('status') not in ('approved','visual_verified') or not a.get('image') or not a.get('sourcePage'): continue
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
            independent=not same_page and independently_permitted_source(p,a,policy)
            # For an unrestricted direct review, one source suffices, even when the prior candidate came from another page.
            # Known restricted assets still need a specifically permitted alternative, not just a different URL.
            if restricted(old) and not independent: continue
            if restricted(a): continue
            if independent and old.get('sha256') and old.get('sha256')==a.get('sha256'): continue
            if not (a.get('variantVerified') is True and a.get('singleProductVerified') is True
                    and a.get('advertisingTextFreeVerified') is True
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
            if not p or not source or not original or not allowed(source,{host(source)}) or page_key(source)!=page_key(original):
                raise ValueError('source_page_mismatch')
            if not isinstance(a.get('sourceName'),str) or not a['sourceName'].strip(): raise ValueError('source_name_missing')
        except (ValueError,TypeError) as e:
            rejected[k]=[str(e)]
            continue
        approved[k]=a
    proposed,report=prepare(rows,photos,candidates,approved,policy,bundled)
    result_sources=dict(sources)
    for k in report['ready']:
        a=approved[k]
        result_sources[k]={'image':proposed[k],'sourceName':a['sourceName'],'sourcePage':a['sourcePage'],'reuseBasis':a.get('reuseBasis') if a.get('reuseBasis') in ('license','permission','affiliate_asset','public_domain','documented_fair_use') and a.get('rightsEvidence') else 'unverified'}
    for k,reasons in rejected.items():
        report['holds'][k]=sorted(set(report['holds'].get(k,[])+reasons))
    # Keep actionable, exact-ID review tasks even without an approval entry.
    report['reviewQueue']=[]
    for k,reasons in sorted(report['holds'].items()):
        c=candidates.get(k,{})
        if c.get('status')!='review_required': continue
        a=approvals.get(k,{})
        tasks=[]
        if 'source_reuse_restricted' in reasons:
            tasks.append('find_permitted_alternative_or_obtain_specific_permission')
        if any(x in reasons for x in ('visual_identity_unverified','variantVerified_missing','singleProductVerified_missing','visualEvidence_missing','volume_evidence_missing')):
            tasks.append('visually_check_exact_product_packaging_and_volume')
        if 'advertising_text_unverified_or_present' in reasons:
            tasks.append('visually_check_no_added_advertising_text_or_find_replacement')
        if any(x in reasons for x in ('binaryHashVerified_missing','binary_identity_unverified','duplicate_image','invalid_image')):
            tasks.append('reconcile_verified_binary_and_image_identity')
        if 'browser_unverified' in reasons: tasks.append('verify_actual_browser_loading')
        if 'identity_changed' in reasons or 'source_page_mismatch' in reasons: tasks.append('reconcile_current_catalog_identity_and_source')
        if not tasks: tasks.append('review_remaining_gate_evidence')
        report['reviewQueue'].append({'id':k,'identity':c.get('identity',{}),'page':c.get('page'),'image':c.get('image'),'sha256':c.get('sha256'),'reasons':reasons,'tasks':tasks,'publicationAllowed':False})
    report['unreviewedCandidates']=sum(v.get('status')=='review_required' and k not in approvals for k,v in candidates.items())
    return proposed,result_sources,report

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for k in ('effective','photos','sources','candidates','ledger','approvals','policy','bundled','out'):
        parser.add_argument('--'+k,required=True)
    args=parser.parse_args()
    out=Path(args.out).resolve()
    repo=Path(__file__).resolve().parents[2]
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside checkout')
    maps=stage(*(read(Path(getattr(args,k))) for k in ('effective','photos','sources','candidates','ledger','approvals','policy','bundled')))
    for name,value in zip(('officialProductPhotos.json','productPhotoSources.json','publication-report.json'),maps):
        atomic(out/name,value)
