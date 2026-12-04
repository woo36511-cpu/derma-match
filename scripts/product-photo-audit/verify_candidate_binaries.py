"""Probe only previously recorded candidate assets; never approve or publish."""
import argparse, hashlib, json, time, re
from pathlib import Path
from collections import Counter
from collect_photos import Fetcher, Hold, Retry, inspect_image, allowed, MAX_IMG, read, atomic, failure, BAD

HOSTS={
    '라운드랩': {'roundlab.co.kr','www.roundlab.co.kr'},
    '라타플랑': {'rataplan.co.kr','www.rataplan.co.kr'},
    '랑벨': {'godomall.speedycdn.net','lanbelle.com','www.lanbelle.com'},
}
def verify(repo, out):
    rows={str(p['id']):p for p in read(repo/'src/data/retailRoutineLookup.json')}
    photos=read(repo/'src/data/officialProductPhotos.json')
    evidence=read(repo/'scripts/product-photo-audit/pilot-evidence.json')['records']
    previous=read(out,{})
    persisted=read(repo/'docs/dearsince-photo-audit-state.json',{}).get('records',{})
    fetch=Fetcher(); urls=set(photos.values()); seen={}
    result={}
    for r in evidence:
        key=r['id']; row=rows.get(key); img=r.get('image'); old=previous.get(key,{})
        if not row or any(row.get(k)!=r.get(k) for k in ('name','volume')) or key in photos:
            result[key]={'status':'hold','reason':'catalog_identity_changed_or_photo_present'}; continue
        if r.get('status')!='visual_match_rights_pending' or not img:
            result[key]={'status':'hold','reason':'no_accepted_candidate'}; continue
        cached=persisted.get(key,{})
        # Reuse prior decoded artifact evidence only for the unchanged exact listing and image.
        if (cached.get('id')==key and cached.get('name')==row.get('name')
            and cached.get('volume')==row.get('volume') and cached.get('listingUrl')==row.get('listingUrl')
            and cached.get('image')==img and cached.get('page')==r.get('page')
            and cached.get('status')=='decoded_review_only' and cached.get('binaryHashVerified') is True
            and re.fullmatch(r'[0-9a-f]{64}',cached.get('sha256',''))
            and isinstance(cached.get('bytes'),int) and 0<cached['bytes']<=MAX_IMG
            and cached.get('contentType') in ('image/jpeg','image/png','image/webp')
            and cached.get('binaryEvidence') and cached.get('binaryCheckedAt')
            and allowed(img,HOSTS.get(row['brand'],set())) and not BAD.search(img) and img not in urls):
            result[key]={**cached,'binaryReused':True,'rightsConfirmed':False,'productionBrowserVerified':False,'publicationAllowed':False}
            seen.setdefault(cached['sha256'],[]).append(key)
            continue
        if old.get('image')==img and (old.get('status')=='hold' or (old.get('nextRetry') or 0)>time.time()):
            result[key]=old; continue
        n=old.get('attempts',0)+1 if old.get('image')==img else 1
        try:
            hosts=HOSTS.get(row['brand'],set())
            if not allowed(img,hosts) or BAD.search(img) or img in urls: raise Hold('unapproved_host_or_duplicate_url')
            data,ctype,final=fetch.get(img,hosts,MAX_IMG)
            if final!=img: raise Hold('image_redirect')
            sha=inspect_image(data,ctype)
            v={'status':'decoded_review_only','image':img,'sha256':sha,'bytes':len(data),'contentType':ctype}
            seen.setdefault(sha,[]).append(key)
        except (Hold,Retry) as e: v=failure(n,e)
        result[key]={**v,'image':img,'attempts':n,'rightsConfirmed':False,'productionBrowserVerified':False}
        atomic(out,result)
    for keys in seen.values():
        if len(keys)>1:
            for key in keys: result[key]['status']='hold'; result[key]['reason']='duplicate_candidate_hash'
    atomic(out,result)
    print(json.dumps(dict(Counter(r['status'] for r in result.values()))))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--out',required=True)
    args=p.parse_args();repo=Path(args.repo).resolve();out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('output must be outside repo')
    verify(repo,out)
