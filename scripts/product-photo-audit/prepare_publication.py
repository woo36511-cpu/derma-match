"""Stage only explicitly reviewed photo additions; never mutate catalog or deploy."""
import argparse, re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from collect_photos import read, atomic, allowed, host, checkpoint_identity, BAD

def prepare(rows, photos, candidates, approvals):
    if len({str(p['id']) for p in rows}) != len(rows):
        raise ValueError('duplicate effective product IDs')
    result=dict(photos)
    byid={str(p['id']):p for p in rows}
    urls={p.get('image') for p in rows if p.get('image')} | set(photos.values())
    hashes=Counter(v.get('sha256') for v in candidates.values() if v.get('sha256'))
    candidate_urls=Counter(v.get('image') for v in candidates.values() if v.get('image'))
    reasons={}
    ready=[]
    for key,a in approvals.items():
        p=byid.get(key); c=candidates.get(key,{})
        bad=[]
        if not p or c.get('identity')!=checkpoint_identity(p) or a.get('identity')!=checkpoint_identity(p):
            bad.append('identity_changed')
        if c.get('status')!='review_required' or a.get('status')!='approved':
            bad.append('not_reviewed')
        image=c.get('image'); digest=c.get('sha256')
        if a.get('image')!=image or a.get('sha256')!=digest or not re.fullmatch(r'[a-f0-9]{64}',str(digest or '')):
            bad.append('binary_identity_unverified')
        try:
            if not image or not allowed(image,{host(image)}) or BAD.search(image):
                bad.append('invalid_image')
        except (ValueError,TypeError):
            bad.append('invalid_image')
        if image in urls or candidate_urls[image]>1 or hashes[digest]>1:
            bad.append('duplicate_image')
        for flag in ('rightsConfirmed','binaryHashVerified','productionBrowserVerified','variantVerified','singleProductVerified'):
            if a.get(flag) is not True: bad.append(flag+'_missing')
        for field in ('rightsEvidence','browserEvidence','visualEvidence','reviewedAt'):
            if not isinstance(a.get(field),str) or not a[field].strip(): bad.append(field+'_missing')
        if c.get('volumeEvidencePending') and not a.get('volumeEvidence'):
            bad.append('volume_evidence_missing')
        # Existing images are never replaced here; a separate broken-source
        # repair must verify all actual rendered fallbacks and their identity.
        if p and (p.get('image') or photos.get(key)): bad.append('existing_photo_preserved')
        if bad:
            reasons[key]=bad
        else:
            result[key]=image
            ready.append(key)
    return result, {'ready':ready,'readyCount':len(ready),'candidateCount':sum(v.get('status')=='review_required' for v in candidates.values()),'approvalCount':len(approvals),'holds':reasons,'publicationPerformed':False}

if __name__=='__main__':
    a=argparse.ArgumentParser()
    for k in ('effective','photos','candidates','approvals','out'): a.add_argument('--'+k,required=True)
    args=a.parse_args()
    out=Path(args.out).resolve()
    # Always stage outside the checkout; no write to the production map.
    repo=Path(__file__).resolve().parents[2]
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repository')
    inputs=[Path(getattr(args,k)).resolve() for k in ('effective','photos','candidates','approvals')]
    if any(x==out or out in x.parents for x in inputs): raise SystemExit('staging cannot overlap inputs')
    photos,report=prepare(*(read(x) for x in inputs))
    atomic(out/'officialProductPhotos.proposed.json',photos)
    atomic(out/'publication-report.json',report)
