"""Produce an exact-ID photo-map and attribution proposal; no deployment."""
import argparse
from pathlib import Path
from collect_photos import read,atomic,checkpoint_identity,allowed,host,page_key
from prepare_publication import prepare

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
            if not isinstance(a.get('sourceTermsEvidence'),str) or not a['sourceTermsEvidence'].strip(): raise ValueError('source_terms_unverified')
        except (ValueError,TypeError) as e:
            rejected[k]=[str(e)]
            # A missing reuse document is not a reason to discard separately
            # verified visual/variant/binary facts for this exact candidate.
            # Strip the reuse basis so prepare() cannot stage this record.
            if (str(e)=='source_terms_unverified' and p and
                    a.get('identity')==c.get('identity')==checkpoint_identity(p) and
                    a.get('image')==c.get('image') and a.get('sha256')==c.get('sha256')):
                approved[k]={**a,'reuseBasis':None}
            continue
        approved[k]=a
    proposed,report=prepare(rows,photos,candidates,approved,policy,bundled)
    result_sources=dict(sources)
    for k in report['ready']:
        a=approved[k]
        result_sources[k]={'image':proposed[k],'sourceName':a['sourceName'],'sourcePage':a['sourcePage'],'reuseBasis':a['reuseBasis']}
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
        elif 'reuse_basis_unverified' in reasons or 'source_terms_unverified' in reasons or not a.get('sourceTermsEvidence'):
            tasks.append('verify_source_and_document_lawful_reuse_basis')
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
