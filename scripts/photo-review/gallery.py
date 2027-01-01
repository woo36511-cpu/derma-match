"""Read-only visual review of previously collected catalog images. No approvals."""
import base64, collections, concurrent.futures, datetime, html, ipaddress, json, os, socket, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'product-photo-audit'))
from collect_photos import Fetcher, MAX_IMG, allowed, host, inspect_image, read
from playwright.sync_api import sync_playwright

# Only already collected origins. Additional origins require review.
ORIGINS=set('arencia.co.kr bioturm.co.kr byur.com cafe24img.poxo.com drhaskin.co.kr ecimg.cafe24img.com embryolissekorea.com fleef.co.kr full-y.co.kr lemieuxskincare.co.kr lindsayshop.com m.mastina.co.kr milktouch.co.kr mixsoon.co.kr mommy-care.co.kr naosmall.kr neogenlab.co.kr nutseline.com physiodermie.co.kr rataplan.co.kr roundlab.co.kr thewhoo.com tyfmall.co.kr whooroyalart.cafe24.com www.biodance.co.kr www.cureofficial.com www.graymelin.com www.lalarecipe.co.kr www.medipeel.co.kr www.rataplan.co.kr www.re-nk.co.kr www.roundlab.co.kr www.yourmornight.com yonka.co.kr'.split())

def retrieve(group):
    hostname, rows=group
    if hostname not in ORIGINS: return
    fetch=Fetcher()
    for x in rows:
        try:
            assert allowed(x['image'], {hostname})
            addresses=socket.getaddrinfo(hostname,443,type=socket.SOCK_STREAM)
            if not addresses or not all(ipaddress.ip_address(info[4][0]).is_global for info in addresses):
                raise ValueError('Non-public origin')
            data,mime,_=fetch.get(x['image'],{hostname},MAX_IMG)
            digest=inspect_image(data,mime,allow_mime_mismatch=True)
            if digest!=x['sha256']: raise ValueError('Image changed since collection')
            x['data']='data:'+mime+';base64,'+base64.b64encode(data).decode('ascii')
        except Exception as exc:
            x['failure']=str(exc)[:90]
        x['checkedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()

def main():
    temp=Path(os.environ['RUNNER_TEMP'])
    out=temp/'gallery'
    out.mkdir(exist_ok=True)
    report=read(temp/'photo-proposal/publication-report.json')
    rows=[{'index':i, **{k:c.get(k) for k in ('id','image','sha256','identity','page','sourceRightsDisposition')}}
        for i,c in enumerate(c for c in report['reviewQueue']
            if c['lane'] in ('review_image_once','permitted_source_alternative') and c.get('image')
            and c.get('sha256') and 'takedown' not in str(c.get('sourceRightsDisposition')) and
            'takedown' not in str(c.get('reasons')) )][:360]
    groups=collections.defaultdict(list)
    for row in rows: groups[host(row['image'])].append(row)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(retrieve,groups.items()))
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        page=browser.new_page(viewport={'width':1250,'height':1360},offline=True)
        for start in range(0,len(rows),25):
            block=rows[start:start+25]
            cards=['<style>*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:repeat(5,250px)}article{font:18px sans-serif;border:1px solid #ddd;width:250px;height:272px}img{display:block;width:246px;height:246px;object-fit:contain}</style>']
            for x in block:
                src=x.pop('data',None)
                cards.append(f'<article>#{x["index"]}'+(f'<img src="{html.escape(src,quote=True)}">' if src else ' unavailable')+'</article>')
            page.set_content(''.join(cards))
            dims=page.locator('article').evaluate_all('els=>els.map(e=>{const i=e.querySelector("img");return i&&i.complete?[i.naturalWidth,i.naturalHeight]:[0,0]})')
            for x,(width,height) in zip(block,dims):
                x.update(width=width,height=height,decoded=bool(width and height))
            page.screenshot(path=str(out/f'review-{start:03}.jpg'),quality=92)
        browser.close()
    (out/'manifest.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')
    print('Pending visual review:',len(rows),'browser decoded:',sum(x['decoded'] for x in rows))
if __name__=='__main__': main()
