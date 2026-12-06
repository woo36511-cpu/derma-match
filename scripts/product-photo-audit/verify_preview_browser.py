"""Check actual image loading in Chromium for otherwise-ready candidates only.

Never grants visual approval, rights, or deployment; stores exact-URL/digest receipts
in the review-only checkpoint. Honors existing source restrictions and robots.
"""
import argparse, hashlib, html, time
from pathlib import Path
from urllib.robotparser import RobotFileParser
from collect_photos import Fetcher, Hold, Retry, UA, MAX_IMG, allowed, host, encoded_url, read, atomic, retry_delay
from stage_thumbnail_batch import stage

def browser_queue(report, state, now):
    for key,reasons in sorted(report['holds'].items()):
        if set(reasons)!={'browser_unverified'}: continue
        c=state.get(key,{})
        old=c.get('browserVerification') or {}
        same=old.get('image')==c.get('image') and old.get('expectedSha256')==c.get('sha256')
        if same and (old.get('attempts',0)>=5 or old.get('nextRetry',0)>now or old.get('terminal')): continue
        yield key,c,old if same else {}

def verify(browser,fetch,c,old):
    image=c['image']; digest=c['sha256']; h=host(image); url=encoded_url(image)
    now=time.time(); receipt={'image':image,'expectedSha256':digest,'attempts':old.get('attempts',0)+1,'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'status':'failed'}
    page=None
    try:
        if not allowed(image,{h}): raise Hold('invalid_image_url')
        if h not in fetch.robots:
            try: b,_,_=fetch.raw('https://'+h+'/robots.txt',{h},500000)
            except Hold as exc:
                if str(exc)!='http_404': raise
                b=b'User-agent: *\nDisallow:'
            rp=RobotFileParser(); rp.parse(b.decode('utf-8','replace').splitlines()); fetch.robots[h]=rp
        if not fetch.robots[h].can_fetch(UA,url): raise Hold('robots_disallowed')
        time.sleep(max(0,2-(time.monotonic()-fetch.last.get(h,0)))); fetch.last[h]=time.monotonic()
        page=browser.new_page(user_agent=UA,service_workers='block')
        # The only network request allowed is the exact registered image. No source redirects.
        page.route('**/*',lambda route: route.continue_() if route.request.url==url else route.abort())
        with page.expect_response(lambda response: response.url==url,timeout=15000) as observed:
            page.set_content('<img id="photo" src="'+html.escape(url,quote=True)+'">',wait_until='domcontentloaded',timeout=15000)
        response=observed.value
        if response.status in (408,429,500,502,503,504): raise Retry('http_'+str(response.status),retry_delay(response.headers.get('retry-after')))
        if response.status!=200: raise Hold('http_'+str(response.status))
        data=response.body()
        if len(data)>MAX_IMG: raise Hold('response_too_large')
        actual=hashlib.sha256(data).hexdigest()
        if actual!=digest: raise Hold('image_hash_changed')
        dims=page.locator('#photo').evaluate('async e => { await e.decode(); return [e.naturalWidth,e.naturalHeight]; }',timeout=15000)
        if min(dims)<=0: raise Hold('browser_decode_failed')
        receipt.update(status='verified',sha256=actual,width=dims[0],height=dims[1])
    except Hold as exc:
        receipt.update(reason=str(exc),terminal=True)
    except Retry as exc:
        receipt.update(reason=str(exc),nextRetry=now+max(exc.retry_after,min(86400,900*2**min(receipt['attempts'],6))))
    except Exception as exc:
        receipt.update(reason=type(exc).__name__,nextRetry=now+min(86400,900*2**min(receipt['attempts'],6)))
    finally:
        if page is not None: page.close()
    return receipt

def run(args):
    root=Path(args.repo); state_path=Path(args.state); state=read(state_path)
    photos=read(root/'src/data/officialProductPhotos.json')
    rows=read(Path(args.effective)); policy=read(root/'scripts/product-photo-audit/policy.seed.json')
    approvals=read(root/'scripts/product-photo-audit/approved-thumbnail-evidence.json')
    ledger=read(root/'docs/dearsince-photo-audit-state.json')
    bundled=read(root/'src/data/bundledProductPhotos.json',{})
    _,_,report=stage(rows,photos,{},state,ledger,approvals,policy,bundled)
    queue=list(browser_queue(report,state,time.time()))[:10]
    if not queue:
        print('No otherwise-ready candidates require browser verification'); return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        fetch=Fetcher()
        for key,c,old in queue:
            c['browserVerification']=verify(browser,fetch,c,old)
            atomic(state_path,state)
            print(key,c['browserVerification']['status'],c['browserVerification'].get('reason',''))
        browser.close()

if __name__=='__main__':
    a=argparse.ArgumentParser()
    for k in ('repo','state','effective'): a.add_argument('--'+k,required=True)
    run(a.parse_args())
