"""Check existing image fallbacks before queuing confirmed broken products."""
import re,time
from urllib.parse import urlsplit,unquote
from collect_photos import Fetcher,Hold,Retry,inspect_image,allowed_image,host,MAX_IMG,BAD,checkpoint_identity

def sources_for(p, photos, bundled):
    sources=[]
    for src in (photos.get(str(p['id'])),p.get('image')):
        if not isinstance(src,str): continue
        for candidate in (bundled.get(src),src):
            if isinstance(candidate,str) and re.match(r'^(?:/(?!/)|https://)',candidate) and candidate not in sources:
                sources.append(candidate)
    return sorted(sources,key=lambda v:not v.startswith('/'))

def probe(src,p,policy,repo,fetch):
    if BAD.search(src): return 'unknown','placeholder_needs_visual_review'
    if src.startswith('/'):
        root=(repo/'public').resolve()
        path=(root/unquote(urlsplit(src).path).lstrip('/')).resolve()
        if root not in path.parents: return 'unknown','invalid_local_path'
        if not path.is_file(): return 'broken','local_file_missing'
        if path.stat().st_size>MAX_IMG: return 'unknown','response_too_large'
        data=path.read_bytes()
        ctype={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}.get(path.suffix.lower())
    else:
        cfg=policy.get(p.get('brand')) or {}
        if cfg.get('collectionAccessDenied') or not allowed_image(src,cfg): return 'unknown','source_not_approved'
        try:
            data,ctype,final=fetch.get(src,{host(src)},MAX_IMG)
            if final!=src: return 'unknown','redirect'
        except Retry as e: return 'retry',e
        except Hold as e: return ('broken' if str(e) in ('http_404','http_410') else 'unknown'),str(e)
    try:
        inspect_image(data,ctype,allow_mime_mismatch=True)
        return 'healthy','decoded'
    except Hold as e:
        return ('broken' if str(e)=='image_decode_failed' else 'unknown'),str(e)

def audit(rows,photos,bundled,policy,repo,state,limit=20,now=None,fetch=None):
    now=time.time() if now is None else now
    fetch=fetch or Fetcher()
    checked=0
    for p in sorted(rows,key=lambda x:str(x['id'])):
        key=str(p['id']); current=sources_for(p,photos,bundled)
        if not (photos.get(key) or p.get('image')): continue
        entry=state.get(key,{})
        if entry.get('identity')!=checkpoint_identity(p): entry={}
        prior=entry.get('photoHealth',{})
        if prior.get('sources')!=current: prior={}
        if prior.get('status') in ('healthy','broken','unknown') and now-prior.get('checkedAt',0)<604800: continue
        if prior.get('status') in ('healthy','broken','unknown'): prior={}
        if prior.get('attempts',0)>=5 or prior.get('nextRetry',0)>now: continue
        if checked>=limit: break
        checked+=1
        outcomes=[]; delay=0
        for src in current:
            status,reason=probe(src,p,policy,repo,fetch)
            if status=='retry':
                delay=max(delay,reason.retry_after)
                reason=str(reason)
            outcomes.append({'source':src,'status':status,'reason':reason})
            if status=='healthy': break
        statuses={x['status'] for x in outcomes}
        status='healthy' if 'healthy' in statuses else 'unknown' if 'unknown' in statuses else 'retry' if 'retry' in statuses else 'broken'
        n=prior.get('attempts',0)+1
        health={'sources':current,'status':status,'checks':outcomes,'attempts':n,'checkedAt':now}
        if status=='retry': health['nextRetry']=now+max(delay,min(86400,900*2**n))
        if not entry:
            entry={'status':'hold','reason':'existing_photo_audit_only','auditOnly':True,'attempts':0,'identity':checkpoint_identity(p)}
        entry['photoHealth']=health
        state[key]=entry
    return checked

def repair_needed(p,photos,bundled,entry):
    h=entry.get('photoHealth',{})
    current=sources_for(p,photos,bundled)
    if entry.get('identity')!=checkpoint_identity(p) or not current: return False
    if h.get('status')=='broken' and h.get('sources')==current: return True
    # A decodable logo, model or unrelated image is still unsuitable.
    # Never treat a failed network request or duplicate URL alone as visual evidence.
    v=entry.get('photoVisualDefect') or {}
    checks=v.get('checks') or []
    if v.get('sources')!=current or v.get('status')!='verified_unsuitable' or not isinstance(checks,list): return False
    if len(checks)!=len(current) or not all(isinstance(x,dict) for x in checks): return False
    return ({x.get('source') for x in checks}==set(current)
            and all(x.get('reason') in ('brand_logo_not_product','person_not_product','wrong_product','added_advertising','bundle_not_product')
                    and isinstance(x.get('visualEvidence'),str) and bool(x['visualEvidence'].strip())
                    and bool(x.get('reviewedAt')) for x in checks))
