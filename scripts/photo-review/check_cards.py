"""Verify changed photo URLs in real search cards, without adding products to a routine."""
import datetime
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright, Error

ROOT = Path('src/data')
TEMP = Path(os.environ['RUNNER_TEMP'])
BASE = os.environ['PHOTO_BASE']
if not re.fullmatch('[0-9a-f]{40}', BASE):
    raise ValueError('An exact baseline commit is required')
target = 'https://dearsince.vercel.app/' if os.environ.get('PHOTO_LIVE')=='true' else 'http://127.0.0.1:4081/'

def load(path):
    return json.loads(path.read_text(encoding='utf-8'))

def prior(path):
    return json.loads(subprocess.check_output(['git','show',BASE+':'+str(path)]))

def delta():
    photos = ROOT/'officialProductPhotos.json'
    sources = ROOT/'productPhotoSources.json'
    before, current = prior(photos), load(photos)
    old_refs, refs = prior(sources), load(sources)
    entries = {str(row['id']):row for row in load(TEMP/'photo-index.json')}
    if before.keys()-current.keys() or old_refs.keys()-refs.keys():
        raise ValueError('Photo removal requires separate review')
    for key, image in current.items():
        if before.get(key)==image:
            continue
        if key not in entries or refs.get(key,{}).get('image')!=image:
            raise ValueError('Missing searchable product or matching attribution: '+key)
        yield dict(id=key, name=entries[key]['name'], volume=entries[key].get('volume'), image=image)

def check(page, item):
    box = page.locator('#routine-lookup-input')
    box.fill(item['name'])
    card = page.locator('section[aria-labelledby="routine-lookup-title"] li').filter(
        has=page.get_by_text(item['name'],exact=True))
    if item['volume']:
        card = card.filter(has_text=item['volume'])
    image = card.locator('img').first
    image.scroll_into_view_if_needed(timeout=3000)
    page.wait_for_function('img => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0',
                           arg=image.element_handle(timeout=3000), timeout=10000)
    obs=image.evaluate('img => ({src:img.currentSrc, width:img.naturalWidth, height:img.naturalHeight, complete:img.complete})')
    return {**obs,'ok':obs['src']==urljoin(target,item['image']) and image.is_visible()}

def main():
    items=list(delta())
    results={}
    print('Search-card checks:',len(items),target,flush=True)
    if not items:
        print('No image changes')
        return
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        page=browser.new_page(service_workers='block',viewport={'width':1200,'height':950})
        # Never submit user data or record an analytics event.
        page.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and
            (r.request.url.startswith(target) or r.request.resource_type=='image') else r.abort())
        for attempt in range(1,3):
            pending=[x for x in items if not results.get(x['id'],{}).get('ok')]
            if not pending: break
            page.goto(target,wait_until='domcontentloaded')
            page.get_by_text('지금 쓰는 화장품 찾기',exact=True).first.click()
            page.locator('#routine-lookup-input').wait_for()
            for item in pending:
                try:
                    status=check(page,item)
                except Error as e:
                    status={'ok':False,'error':str(e)[:200]}
                results[item['id']]={**item,**status,'attempt':attempt,
                    'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
                if not status['ok']:
                    print('Check again:',item['id'],status,flush=True)
            report={'target':target,'base':BASE,'expected':len(items),
                'passed':sum(x['ok'] for x in results.values()),'cards':list(results.values())}
            (TEMP/'photo-card-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
            print('Pass',report['passed'],'of',len(items),'attempt',attempt,flush=True)
        browser.close()
    if report['passed']!=len(items):
        raise SystemExit('Unverified product images remain')
if __name__=='__main__': main()
