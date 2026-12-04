#!/usr/bin/env python3
"""Read-only repository input; writes only a separate review/staging directory."""
import argparse, hashlib, io, json, re, time, unicodedata, fcntl
from email.utils import parsedate_to_datetime
from collections import Counter
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit, parse_qs, quote
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
from urllib.robotparser import RobotFileParser
from PIL import Image

UA='DearSincePhotoAudit/0.1'
MAX_HTML=3_000_000
MAX_IMG=8_000_000
Image.MAX_IMAGE_PIXELS=20_000_000
PR465=['7245cf88c4cf47c21d0ec965','cfcbb74bd13c2020de4e5194','655fa1c269f39e4b25e8a226','2f547fa686e7858972fa9490','bc36173074b999eded82f9f4','6d6868d7e13cca1f99350905','23e71e91524b6e89ecdb48c0','4f8b144d072ad8fe989e6301','e521aca81c5dbd25f16fbf2f','fb9ed430d47bec1c979c88dd','5ad25b83cbdd72edf9cbce46','1affa3219f1c7d85880d2202','98cbce8d6d378b6ef12195f8','4ec8185f4e88bfc343c8adaf','adc28dc8705d3b82e908889b','6d563b0a9104ec19fe53f8d9']
PR465=['listed:'+x for x in PR465]
VOL=re.compile(r'(?<![\d.])(\d+(?:\.\d+)?)\s*(ml|㎖|g|그램|밀리리터|매|ea|개)(?![a-z])', re.I)
BAD=re.compile(r'placeholder|no[_-]?image|empty[_-]?thumb|default[_-]?image|(?:^|[/_-])logo(?:[./_-]|$)',re.I)
class Hold(Exception): pass
class Retry(Exception):
    def __init__(self, reason, retry_after=0):
        super().__init__(reason); self.retry_after=retry_after

def retry_delay(value, now=None):
    if not value: return 0
    try: return max(0, int(value))
    except ValueError:
        try: return max(0, parsedate_to_datetime(value).timestamp()-(time.time() if now is None else now))
        except (ValueError, TypeError, OverflowError): return 0

def read(p, default=None):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default

def atomic(p, v):
    p.parent.mkdir(parents=True,exist_ok=True)
    t=p.with_suffix(p.suffix+'.tmp'); t.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8'); t.replace(p)

def norm(s): return ''.join(c for c in unicodedata.normalize('NFKC',str(s)).casefold() if c.isalnum())
def volumes(s):
    return {(float(n),{'㎖':'ml','밀리리터':'ml','그램':'g','ea':'개'}.get(u.lower(),u.lower())) for n,u in VOL.findall(unicodedata.normalize('NFKC',str(s)))}
def namekey(s,p):
    s=unicodedata.normalize('NFKC',str(s))
    # Only observed, non-variant efficacy labels for this official store.
    if p.get('brand')=='그레이멜린':
        s=re.sub(r'\s*\[(?:집중진정|수분진정|보습진정|긴급진정|탄력충전|수분보습|미백광채|모공탄력|장벽강화|쌀알결광|영양보습|피지조절|매끈탄력|탄력케어|진정장벽|미백윤기|밸런스케어|매끈결광|탄력영양)\]\s*
    for b in sorted([norm(p.get('brand','')),norm(p.get('brandAlias',''))],key=len,reverse=True):
        if b and k.startswith(b): return k[len(b):]
    return k

def match(p,title,size=''):
    expected=volumes(p.get('volume','')); observed=volumes(title)|volumes(size)
    if len(expected)!=1 or observed!=expected: raise Hold('volume_missing_or_mismatch')
    if re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|본품\s*\+|리필',title,re.I) and not re.search(r'세트|기획|증정|리필',p['name']): raise Hold('bundle_or_variant')
    keys={namekey(n,p) for n in [p['name'],*(p.get('aliases') or [])]}
    if namekey(title,p) not in keys: raise Hold('name_mismatch')

def host(url): return (urlsplit(url).hostname or '').lower()
def allowed(url,hosts):
    s=urlsplit(url)
    return s.scheme=='https' and not s.username and not s.password and s.port in (None,443) and host(url) in hosts

def encoded_url(url):
    s=urlsplit(url)
    return urlunsplit((s.scheme,s.netloc,quote(s.path,safe="/%:@!def page_key(url):'()*+,;=-._~"),quote(s.query,safe="%=&?/:+;,@!
    s=urlsplit(url); q=parse_qs(s.query); m=re.match(r'^/product/[^/]+/(\d+)(?:/|$)',s.path)
    sku=m.group(1) if m else next((q[k][0] for k in ['product_no','goodsNo','branduid'] if q.get(k)),None)
    return (re.sub(r'^(www|m)\.','',host(url)),sku or urlsplit(encoded_url(url)).path+'?'+urlsplit(encoded_url(url)).query)

class Parser(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.meta={}; self.ld=[]; self.capture=False; self.buf=[]; self.canonical=None; self.row=None; self.cell=None; self.fields={}
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='tr': self.row=[]; self.cell=None
        elif tag in ('th','td') and self.row is not None: self.cell=[]
        if tag=='meta': self.meta.setdefault(a.get('property') or a.get('name'),a.get('content',''))
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a.get('href')
        if tag=='script' and a.get('type','').lower()=='application/ld+json': self.capture=True; self.buf=[]
    def handle_data(self,d):
        if self.capture: self.buf.append(d)
        if self.cell is not None: self.cell.append(d)
    def handle_endtag(self,tag):
        if tag in ('th','td') and self.row is not None and self.cell is not None:
            self.row.append(' '.join(''.join(self.cell).split())); self.cell=None
        elif tag=='tr' and self.row is not None:
            if len(self.row)==2:
                key=norm(self.row[0])
                if key in ('상품명','용량','내용물의용량','내용물의용량또는중량','용량또는중량'):
                    self.fields.setdefault(key,set()).add(self.row[1])
            self.row=None; self.cell=None
        if tag=='script' and self.capture:
            self.capture=False
            try: self.ld.append(json.loads(''.join(self.buf)))
            except ValueError: pass

def nodes(v):
    if isinstance(v,list):
        for x in v: yield from nodes(x)
    elif isinstance(v,dict):
        yield v
        for k in ('@graph','mainEntity'): yield from nodes(v.get(k))

def candidate(p,html,url):
    h=Parser(); h.feed(html)
    if h.canonical and page_key(urljoin(url,h.canonical))!=page_key(url): raise Hold('canonical_mismatch')
    products=[n for n in nodes(h.ld) if 'Product' in ([n.get('@type')] if isinstance(n.get('@type'),str) else (n.get('@type') or []))]
    found=[]; eligible=[]; mismatched_sku=False
    names=h.fields.get('상품명',set())
    sizes=set().union(*(h.fields.get(k,set()) for k in ('용량','내용물의용량','내용물의용량또는중량','용량또는중량')))
    size=' '.join(sorted(sizes))
    for n in products:
        if n.get('url') and page_key(urljoin(url,n['url']))!=page_key(url):
            mismatched_sku=True; continue
        eligible.append(n)
        try: match(p,n.get('name',''),str(n.get('size') or '')+' '+size)
        except Hold: continue
        images=n.get('image',[]); images=images if isinstance(images,list) else [images]
        if images:
            img=images[0]; img=img.get('url') or img.get('contentUrl') if isinstance(img,dict) else img
            if isinstance(img,str) and img: found.append((urljoin(url,img),n['name'],'jsonld_product'))
    if len(set(found))==1: return found[0]
    if len(set(found))>1: raise Hold('product_identity_or_image_ambiguous')
    # Fallback only to a unique explicitly labelled product name and exact volume.
    # Never override an explicit conflicting product SKU or contradictory JSON-LD volume.
    if len(names)==1 and not mismatched_sku and len(eligible)<=1:
        title=next(iter(names)); img=h.meta.get('og:image','')
        if eligible:
            n=eligible[0]
            observed=volumes(str(n.get('name','')))|volumes(str(n.get('size','')))
            if observed and observed!=volumes(p.get('volume','')): raise Hold('volume_missing_or_mismatch')
            if re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|리필',str(n.get('name','')),re.I): raise Hold('bundle_or_variant')
            if namekey(n.get('name',''),p)!=namekey(title,p): raise Hold('product_identity_or_image_ambiguous')
        match(p,title,size)
        if img: return (urljoin(url,img),title,'labelled_product_og_review')
    if products: raise Hold('product_identity_or_image_ambiguous')
    title=h.meta.get('og:title',''); img=h.meta.get('og:image','')
    match(p,title,size)
    if not img: raise Hold('no_representative_image')
    return (urljoin(url,img),title,'og_manual_review')

class Redirect(HTTPRedirectHandler):
    def __init__(self,hosts): self.hosts=hosts
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl,self.hosts): raise Hold('redirect_not_allowed')
        raise Hold('redirect_requires_explicit_review')

class Fetcher:
    def __init__(self): self.last={}; self.robots={}
    def raw(self,url,hosts,limit):
        if not allowed(url,hosts): raise Hold('host_not_approved')
        h=host(url); time.sleep(max(0,2-(time.monotonic()-self.last.get(h,0)))); self.last[h]=time.monotonic()
        try:
            with build_opener(Redirect(hosts)).open(Request(encoded_url(url),headers={'User-Agent':UA}),timeout=15) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise Hold('response_too_large')
                return data,r.headers.get_content_type(),r.geturl()
        except HTTPError as e:
            if e.code in (408,429,500,502,503,504): raise Retry('http_'+str(e.code),retry_delay(e.headers.get('Retry-After'))) from e
            raise Hold('http_'+str(e.code)) from e
        except (URLError,TimeoutError,OSError) as e: raise Retry(type(e).__name__) from e
    def get(self,url,hosts,limit):
        h=host(url)
        if not allowed(url,hosts): raise Hold('host_not_approved')
        if h not in self.robots:
            try: b,_,_=self.raw('https://'+h+'/robots.txt',hosts,500_000)
            except Hold as e:
                if str(e)!='http_404': raise
                b=b'User-agent: *\nDisallow:'
            rp=RobotFileParser(); rp.parse(b.decode('utf-8','replace').splitlines()); self.robots[h]=rp
        if not self.robots[h].can_fetch(UA,url): raise Hold('robots_disallowed')
        return self.raw(url,hosts,limit)

def inspect_image(data,ctype):
    if ctype not in ('image/jpeg','image/png','image/webp'): raise Hold('invalid_content_type')
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or min(im.size)<120 or max(im.size)>6000 or im.width*im.height>20_000_000: raise Hold('image_size_or_format')
            if im.format != {'image/jpeg':'JPEG','image/png':'PNG','image/webp':'WEBP'}[ctype]: raise Hold('image_mime_mismatch')
            im.verify()
        with Image.open(io.BytesIO(data)) as im: im.load()
    except Hold: raise
    except Exception as e: raise Hold('image_decode_failed') from e
    return hashlib.sha256(data).hexdigest()

def collection_source(p,policy):
    cfg=policy.get(p.get('brand')) or {}
    if cfg.get('collectionAccessDenied') is True: return None
    hosts=set(cfg.get('page_hosts',[]))
    url=(cfg.get('product_urls') or {}).get(p['id']) or p.get('officialUrl') or p.get('listingUrl')
    try: return url if url and allowed(url,hosts) else None
    except (ValueError,TypeError): return None

def collect(p,policy,fetch,seen_urls,seen_hashes):
    cfg=policy.get(p['brand']) or {}; hosts=set(cfg.get('page_hosts',[])); cdns=set(cfg.get('image_hosts',[]))|hosts
    url=collection_source(p,policy)
    if not url: raise Hold('official_source_needed_or_access_denied')
    html,ctype,final=fetch.get(url,hosts,MAX_HTML)
    if page_key(final)!=page_key(url) or ctype not in ('text/html','application/xhtml+xml'): raise Hold('page_redirect_or_type')
    img,title,method=candidate(p,html.decode('utf-8','replace'),final)
    if BAD.search(img) or not allowed(img,cdns): raise Hold('image_host_or_placeholder')
    if img in seen_urls: raise Hold('duplicate_image_review')
    data,ctype,img_final=fetch.get(img,cdns,MAX_IMG)
    if BAD.search(img_final): raise Hold('placeholder_redirect')
    digest=inspect_image(data,ctype)
    if img in seen_urls or img_final in seen_urls or digest in seen_hashes: raise Hold('duplicate_image_review')
    return {'id':p['id'],'name':p['name'],'volume':p['volume'],'brand':p['brand'],'page':final,'image':img_final,'observedName':title,'method':method,'sha256':digest,'status':'review_required','rightsConfirmed':False,'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}

def failure(attempts, error, now=None):
    if isinstance(error, Retry) and attempts<5:
        return {"status":"retry","reason":str(error),"nextRetry":(time.time() if now is None else now)+max(error.retry_after,min(86400,900*2**min(attempts,6)))}
    return {"status":"hold","reason":str(error)}

def checkpoint_identity(p):
    return {k:p.get(k) for k in ('id','brand','name','volume','listingUrl','officialUrl')}

MATCHER_REVISION=2
REVISIT_REASONS={'name_mismatch','product_identity_or_image_ambiguous','invalid_record_or_metadata:UnicodeEncodeError','volume_missing_or_mismatch','image_host_or_placeholder'}

def can_revisit(v):
    return v.get('reason') in REVISIT_REASONS and v.get('matcherRevision',1)<MATCHER_REVISION and v.get('attempts',0)<5

def run_locked(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    if not args.seed and not args.effective: raise SystemExit('full collection requires effective search index')
    photos=read(repo/'src/data/officialProductPhotos.json'); rows=read(repo/'src/data/retailRoutineLookup.json'); policy=read(Path(args.policy))
    if args.effective: rows=read(Path(args.effective))
    if len({str(x['id']) for x in rows})!=len(rows): raise SystemExit('duplicate input IDs')
    state=read(out/'state.json',{}); seen_urls=set(photos.values())|{x['image'] for x in rows if x.get('image')}; seen_hashes=set()
    ledger=read(Path(args.ledger),{}).get('records',{}) if args.ledger else {}
    cached_ids=set()
    for p in rows:
        key=str(p['id']); cached=ledger.get(key,{})
        if (cached.get('id')==key and all(cached.get(k)==p.get(k) for k in ('name','volume','listingUrl'))
            and cached.get('binaryHashVerified') is True and cached.get('image')
            and re.fullmatch(r'[a-f0-9]{64}',cached.get('sha256',''))):
            cached_ids.add(key); seen_urls.add(cached['image']); seen_hashes.add(cached['sha256'])
    # No manual per-brand approval flag: known official hosts can enter the queue.
    # Fetcher still enforces robots, redirects, HTTPS, throttling and host limits.
    if not args.seed: rows=[p for p in rows if collection_source(p,policy)]
    # Resume only matching product identities; never reuse stale SKU evidence.
    current={str(p['id']):p for p in rows}
    for k,v in list(state.items()):
        p=current.get(k)
        if p is not None and v.get('identity')!=checkpoint_identity(p):
            del state[k]
            continue
        if p is not None and v.get('status')=='review_required': seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
    rank={id:i for i,id in enumerate(PR465)}; rows.sort(key=lambda p:(rank.get(p['id'],len(rank)),str(p['id'])))
    if args.seed: rows=[p for p in rows if p['id'] in rank]
    fetch=Fetcher(); count=0; outcomes=Counter()
    for p in rows:
        k=str(p['id']); prev=state.get(k,{})
        if k in cached_ids or photos.get(k) or p.get('image') or prev.get('status')=='review_required': continue
        if prev.get('attempts',0)>=5: continue
        if prev.get('status')=='hold' and not can_revisit(prev): continue
        if prev.get('nextRetry',0)>time.time(): continue
        if count>=args.limit: break
        count+=1; attempts=prev.get('attempts',0)+1
        try:
            v=collect(p,policy,fetch,seen_urls,seen_hashes); seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
        except (Retry, Hold) as e: v=failure(attempts,e)
        except (ValueError, TypeError, KeyError) as e: v={'status':'hold','reason':'invalid_record_or_metadata:'+type(e).__name__}
        v['attempts']=attempts; v['identity']=checkpoint_identity(p); v['matcherRevision']=MATCHER_REVISION
        outcomes[v['status']]+=1; state[k]=v; atomic(out/'state.json',state)
    atomic(out/'state.json',state)
    atomic(out/'report.json',{'attempted':count,'newOutcomes':dict(outcomes),'cachedVerifiedIds':len(cached_ids),'collectionEligibleRows':len(rows),'statuses':dict(Counter(v['status'] for v in state.values())),'candidates':[v for v in state.values() if v['status']=='review_required']})

def run(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    out.mkdir(parents=True,exist_ok=True)
    with (out/'run.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: raise SystemExit('another collector holds staging lock')
        run_locked(args)

if __name__=='__main__':
    a=argparse.ArgumentParser(); a.add_argument('--repo',required=True); a.add_argument('--out',required=True); a.add_argument('--policy',required=True); a.add_argument('--effective'); a.add_argument('--limit',type=int,default=60); a.add_argument('--ledger'); a.add_argument('--seed',action='store_true'); a.add_argument('--revisit-holds',action='store_true'); run(a.parse_args())
, '', s)
    k=norm(VOL.sub('',s))
    for b in sorted([norm(p.get('brand','')),norm(p.get('brandAlias',''))],key=len,reverse=True):
        if b and k.startswith(b): return k[len(b):]
    return k

def match(p,title,size=''):
    expected=volumes(p.get('volume','')); observed=volumes(title)|volumes(size)
    if len(expected)!=1 or observed!=expected: raise Hold('volume_missing_or_mismatch')
    if re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|본품\s*\+|리필',title,re.I) and not re.search(r'세트|기획|증정|리필',p['name']): raise Hold('bundle_or_variant')
    keys={namekey(n,p) for n in [p['name'],*(p.get('aliases') or [])]}
    if namekey(title,p) not in keys: raise Hold('name_mismatch')

def host(url): return (urlsplit(url).hostname or '').lower()
def allowed(url,hosts):
    s=urlsplit(url)
    return s.scheme=='https' and not s.username and not s.password and s.port in (None,443) and host(url) in hosts

def page_key(url):
    s=urlsplit(url); q=parse_qs(s.query); m=re.match(r'^/product/[^/]+/(\d+)(?:/|$)',s.path)
    sku=m.group(1) if m else next((q[k][0] for k in ['product_no','goodsNo','branduid'] if q.get(k)),None)
    return (re.sub(r'^(www|m)\.','',host(url)),sku or s.path+'?'+s.query)

class Parser(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.meta={}; self.ld=[]; self.capture=False; self.buf=[]; self.canonical=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta': self.meta.setdefault(a.get('property') or a.get('name'),a.get('content',''))
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a.get('href')
        if tag=='script' and a.get('type','').lower()=='application/ld+json': self.capture=True; self.buf=[]
    def handle_data(self,d):
        if self.capture: self.buf.append(d)
    def handle_endtag(self,tag):
        if tag=='script' and self.capture:
            self.capture=False
            try: self.ld.append(json.loads(''.join(self.buf)))
            except ValueError: pass

def nodes(v):
    if isinstance(v,list):
        for x in v: yield from nodes(x)
    elif isinstance(v,dict):
        yield v
        for k in ('@graph','mainEntity'): yield from nodes(v.get(k))

def candidate(p,html,url):
    h=Parser(); h.feed(html)
    if h.canonical and page_key(urljoin(url,h.canonical))!=page_key(url): raise Hold('canonical_mismatch')
    products=[n for n in nodes(h.ld) if 'Product' in ([n.get('@type')] if isinstance(n.get('@type'),str) else (n.get('@type') or []))]
    found=[]
    for n in products:
        if n.get('url') and page_key(urljoin(url,n['url']))!=page_key(url): continue
        try: match(p,n.get('name',''),n.get('size',''))
        except Hold: continue
        images=n.get('image',[]); images=images if isinstance(images,list) else [images]
        if images:
            img=images[0]; img=img.get('url') or img.get('contentUrl') if isinstance(img,dict) else img
            if isinstance(img,str) and img: found.append((urljoin(url,img),n['name'],'jsonld_product'))
    if len(set(found))==1: return found[0]
    if products: raise Hold('product_identity_or_image_ambiguous')
    title=h.meta.get('og:title',''); img=h.meta.get('og:image','')
    match(p,title)
    if not img: raise Hold('no_representative_image')
    return (urljoin(url,img),title,'og_manual_review')

class Redirect(HTTPRedirectHandler):
    def __init__(self,hosts): self.hosts=hosts
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl,self.hosts): raise Hold('redirect_not_allowed')
        raise Hold('redirect_requires_explicit_review')

class Fetcher:
    def __init__(self): self.last={}; self.robots={}
    def raw(self,url,hosts,limit):
        if not allowed(url,hosts): raise Hold('host_not_approved')
        h=host(url); time.sleep(max(0,2-(time.monotonic()-self.last.get(h,0)))); self.last[h]=time.monotonic()
        try:
            with build_opener(Redirect(hosts)).open(Request(url,headers={'User-Agent':UA}),timeout=15) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise Hold('response_too_large')
                return data,r.headers.get_content_type(),r.geturl()
        except HTTPError as e:
            if e.code in (408,429,500,502,503,504): raise Retry('http_'+str(e.code),retry_delay(e.headers.get('Retry-After'))) from e
            raise Hold('http_'+str(e.code)) from e
        except (URLError,TimeoutError,OSError) as e: raise Retry(type(e).__name__) from e
    def get(self,url,hosts,limit):
        h=host(url)
        if not allowed(url,hosts): raise Hold('host_not_approved')
        if h not in self.robots:
            try: b,_,_=self.raw('https://'+h+'/robots.txt',hosts,500_000)
            except Hold as e:
                if str(e)!='http_404': raise
                b=b'User-agent: *\nDisallow:'
            rp=RobotFileParser(); rp.parse(b.decode('utf-8','replace').splitlines()); self.robots[h]=rp
        if not self.robots[h].can_fetch(UA,url): raise Hold('robots_disallowed')
        return self.raw(url,hosts,limit)

def inspect_image(data,ctype):
    if ctype not in ('image/jpeg','image/png','image/webp'): raise Hold('invalid_content_type')
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or min(im.size)<120 or max(im.size)>6000 or im.width*im.height>20_000_000: raise Hold('image_size_or_format')
            if im.format != {'image/jpeg':'JPEG','image/png':'PNG','image/webp':'WEBP'}[ctype]: raise Hold('image_mime_mismatch')
            im.verify()
        with Image.open(io.BytesIO(data)) as im: im.load()
    except Hold: raise
    except Exception as e: raise Hold('image_decode_failed') from e
    return hashlib.sha256(data).hexdigest()

def collection_source(p,policy):
    cfg=policy.get(p.get('brand')) or {}
    if cfg.get('collectionAccessDenied') is True: return None
    hosts=set(cfg.get('page_hosts',[]))
    url=(cfg.get('product_urls') or {}).get(p['id']) or p.get('officialUrl') or p.get('listingUrl')
    try: return url if url and allowed(url,hosts) else None
    except (ValueError,TypeError): return None

def collect(p,policy,fetch,seen_urls,seen_hashes):
    cfg=policy.get(p['brand']) or {}; hosts=set(cfg.get('page_hosts',[])); cdns=set(cfg.get('image_hosts',[]))|hosts
    url=collection_source(p,policy)
    if not url: raise Hold('official_source_needed_or_access_denied')
    html,ctype,final=fetch.get(url,hosts,MAX_HTML)
    if page_key(final)!=page_key(url) or ctype not in ('text/html','application/xhtml+xml'): raise Hold('page_redirect_or_type')
    img,title,method=candidate(p,html.decode('utf-8','replace'),final)
    if BAD.search(img) or not allowed(img,cdns): raise Hold('image_host_or_placeholder')
    if img in seen_urls: raise Hold('duplicate_image_review')
    data,ctype,img_final=fetch.get(img,cdns,MAX_IMG)
    if BAD.search(img_final): raise Hold('placeholder_redirect')
    digest=inspect_image(data,ctype)
    if img in seen_urls or img_final in seen_urls or digest in seen_hashes: raise Hold('duplicate_image_review')
    return {'id':p['id'],'name':p['name'],'volume':p['volume'],'brand':p['brand'],'page':final,'image':img_final,'observedName':title,'method':method,'sha256':digest,'status':'review_required','rightsConfirmed':False,'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}

def failure(attempts, error, now=None):
    if isinstance(error, Retry) and attempts<5:
        return {"status":"retry","reason":str(error),"nextRetry":(time.time() if now is None else now)+max(error.retry_after,min(86400,900*2**min(attempts,6)))}
    return {"status":"hold","reason":str(error)}

def checkpoint_identity(p):
    return {k:p.get(k) for k in ('id','brand','name','volume','listingUrl','officialUrl')}

def run_locked(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    if not args.seed and not args.effective: raise SystemExit('full collection requires effective search index')
    photos=read(repo/'src/data/officialProductPhotos.json'); rows=read(repo/'src/data/retailRoutineLookup.json'); policy=read(Path(args.policy))
    if args.effective: rows=read(Path(args.effective))
    if len({str(x['id']) for x in rows})!=len(rows): raise SystemExit('duplicate input IDs')
    state=read(out/'state.json',{}); seen_urls=set(photos.values())|{x['image'] for x in rows if x.get('image')}; seen_hashes=set()
    ledger=read(Path(args.ledger),{}).get('records',{}) if args.ledger else {}
    cached_ids=set()
    for p in rows:
        key=str(p['id']); cached=ledger.get(key,{})
        if (cached.get('id')==key and all(cached.get(k)==p.get(k) for k in ('name','volume','listingUrl'))
            and cached.get('binaryHashVerified') is True and cached.get('image')
            and re.fullmatch(r'[a-f0-9]{64}',cached.get('sha256',''))):
            cached_ids.add(key); seen_urls.add(cached['image']); seen_hashes.add(cached['sha256'])
    # No manual per-brand approval flag: known official hosts can enter the queue.
    # Fetcher still enforces robots, redirects, HTTPS, throttling and host limits.
    if not args.seed: rows=[p for p in rows if collection_source(p,policy)]
    # Resume only matching product identities; never reuse stale SKU evidence.
    current={str(p['id']):p for p in rows}
    for k,v in list(state.items()):
        p=current.get(k)
        if p is not None and v.get('identity')!=checkpoint_identity(p):
            del state[k]
            continue
        if p is not None and v.get('status')=='review_required': seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
    rank={id:i for i,id in enumerate(PR465)}; rows.sort(key=lambda p:(rank.get(p['id'],len(rank)),str(p['id'])))
    if args.seed: rows=[p for p in rows if p['id'] in rank]
    fetch=Fetcher(); count=0
    for p in rows:
        k=str(p['id']); prev=state.get(k,{})
        if k in cached_ids or photos.get(k) or p.get('image') or prev.get('status')=='review_required': continue
        if prev.get('status')=='hold' and not args.revisit_holds: continue
        if prev.get('nextRetry',0)>time.time(): continue
        if count>=args.limit: break
        count+=1; attempts=prev.get('attempts',0)+1
        try:
            v=collect(p,policy,fetch,seen_urls,seen_hashes); seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
        except (Retry, Hold) as e: v=failure(attempts,e)
        except (ValueError, TypeError, KeyError) as e: v={'status':'hold','reason':'invalid_record_or_metadata:'+type(e).__name__}
        v['attempts']=attempts; v['identity']=checkpoint_identity(p); state[k]=v; atomic(out/'state.json',state)
    atomic(out/'state.json',state)
    atomic(out/'report.json',{'attempted':count,'cachedVerifiedIds':len(cached_ids),'collectionEligibleRows':len(rows),'statuses':dict(Counter(v['status'] for v in state.values())),'candidates':[v for v in state.values() if v['status']=='review_required']})

def run(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    out.mkdir(parents=True,exist_ok=True)
    with (out/'run.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: raise SystemExit('another collector holds staging lock')
        run_locked(args)

if __name__=='__main__':
    a=argparse.ArgumentParser(); a.add_argument('--repo',required=True); a.add_argument('--out',required=True); a.add_argument('--policy',required=True); a.add_argument('--effective'); a.add_argument('--limit',type=int,default=60); a.add_argument('--ledger'); a.add_argument('--seed',action='store_true'); a.add_argument('--revisit-holds',action='store_true'); run(a.parse_args())
()*-._~"),''))

def page_key(url):
    s=urlsplit(url); q=parse_qs(s.query); m=re.match(r'^/product/[^/]+/(\d+)(?:/|$)',s.path)
    sku=m.group(1) if m else next((q[k][0] for k in ['product_no','goodsNo','branduid'] if q.get(k)),None)
    return (re.sub(r'^(www|m)\.','',host(url)),sku or s.path+'?'+s.query)

class Parser(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.meta={}; self.ld=[]; self.capture=False; self.buf=[]; self.canonical=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta': self.meta.setdefault(a.get('property') or a.get('name'),a.get('content',''))
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a.get('href')
        if tag=='script' and a.get('type','').lower()=='application/ld+json': self.capture=True; self.buf=[]
    def handle_data(self,d):
        if self.capture: self.buf.append(d)
    def handle_endtag(self,tag):
        if tag=='script' and self.capture:
            self.capture=False
            try: self.ld.append(json.loads(''.join(self.buf)))
            except ValueError: pass

def nodes(v):
    if isinstance(v,list):
        for x in v: yield from nodes(x)
    elif isinstance(v,dict):
        yield v
        for k in ('@graph','mainEntity'): yield from nodes(v.get(k))

def candidate(p,html,url):
    h=Parser(); h.feed(html)
    if h.canonical and page_key(urljoin(url,h.canonical))!=page_key(url): raise Hold('canonical_mismatch')
    products=[n for n in nodes(h.ld) if 'Product' in ([n.get('@type')] if isinstance(n.get('@type'),str) else (n.get('@type') or []))]
    found=[]
    for n in products:
        if n.get('url') and page_key(urljoin(url,n['url']))!=page_key(url): continue
        try: match(p,n.get('name',''),n.get('size',''))
        except Hold: continue
        images=n.get('image',[]); images=images if isinstance(images,list) else [images]
        if images:
            img=images[0]; img=img.get('url') or img.get('contentUrl') if isinstance(img,dict) else img
            if isinstance(img,str) and img: found.append((urljoin(url,img),n['name'],'jsonld_product'))
    if len(set(found))==1: return found[0]
    if products: raise Hold('product_identity_or_image_ambiguous')
    title=h.meta.get('og:title',''); img=h.meta.get('og:image','')
    match(p,title)
    if not img: raise Hold('no_representative_image')
    return (urljoin(url,img),title,'og_manual_review')

class Redirect(HTTPRedirectHandler):
    def __init__(self,hosts): self.hosts=hosts
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl,self.hosts): raise Hold('redirect_not_allowed')
        raise Hold('redirect_requires_explicit_review')

class Fetcher:
    def __init__(self): self.last={}; self.robots={}
    def raw(self,url,hosts,limit):
        if not allowed(url,hosts): raise Hold('host_not_approved')
        h=host(url); time.sleep(max(0,2-(time.monotonic()-self.last.get(h,0)))); self.last[h]=time.monotonic()
        try:
            with build_opener(Redirect(hosts)).open(Request(url,headers={'User-Agent':UA}),timeout=15) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise Hold('response_too_large')
                return data,r.headers.get_content_type(),r.geturl()
        except HTTPError as e:
            if e.code in (408,429,500,502,503,504): raise Retry('http_'+str(e.code),retry_delay(e.headers.get('Retry-After'))) from e
            raise Hold('http_'+str(e.code)) from e
        except (URLError,TimeoutError,OSError) as e: raise Retry(type(e).__name__) from e
    def get(self,url,hosts,limit):
        h=host(url)
        if not allowed(url,hosts): raise Hold('host_not_approved')
        if h not in self.robots:
            try: b,_,_=self.raw('https://'+h+'/robots.txt',hosts,500_000)
            except Hold as e:
                if str(e)!='http_404': raise
                b=b'User-agent: *\nDisallow:'
            rp=RobotFileParser(); rp.parse(b.decode('utf-8','replace').splitlines()); self.robots[h]=rp
        if not self.robots[h].can_fetch(UA,url): raise Hold('robots_disallowed')
        return self.raw(url,hosts,limit)

def inspect_image(data,ctype):
    if ctype not in ('image/jpeg','image/png','image/webp'): raise Hold('invalid_content_type')
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or min(im.size)<120 or max(im.size)>6000 or im.width*im.height>20_000_000: raise Hold('image_size_or_format')
            if im.format != {'image/jpeg':'JPEG','image/png':'PNG','image/webp':'WEBP'}[ctype]: raise Hold('image_mime_mismatch')
            im.verify()
        with Image.open(io.BytesIO(data)) as im: im.load()
    except Hold: raise
    except Exception as e: raise Hold('image_decode_failed') from e
    return hashlib.sha256(data).hexdigest()

def collection_source(p,policy):
    cfg=policy.get(p.get('brand')) or {}
    if cfg.get('collectionAccessDenied') is True: return None
    hosts=set(cfg.get('page_hosts',[]))
    url=(cfg.get('product_urls') or {}).get(p['id']) or p.get('officialUrl') or p.get('listingUrl')
    try: return url if url and allowed(url,hosts) else None
    except (ValueError,TypeError): return None

def collect(p,policy,fetch,seen_urls,seen_hashes):
    cfg=policy.get(p['brand']) or {}; hosts=set(cfg.get('page_hosts',[])); cdns=set(cfg.get('image_hosts',[]))|hosts
    url=collection_source(p,policy)
    if not url: raise Hold('official_source_needed_or_access_denied')
    html,ctype,final=fetch.get(url,hosts,MAX_HTML)
    if page_key(final)!=page_key(url) or ctype not in ('text/html','application/xhtml+xml'): raise Hold('page_redirect_or_type')
    img,title,method=candidate(p,html.decode('utf-8','replace'),final)
    if BAD.search(img) or not allowed(img,cdns): raise Hold('image_host_or_placeholder')
    if img in seen_urls: raise Hold('duplicate_image_review')
    data,ctype,img_final=fetch.get(img,cdns,MAX_IMG)
    if BAD.search(img_final): raise Hold('placeholder_redirect')
    digest=inspect_image(data,ctype)
    if img in seen_urls or img_final in seen_urls or digest in seen_hashes: raise Hold('duplicate_image_review')
    return {'id':p['id'],'name':p['name'],'volume':p['volume'],'brand':p['brand'],'page':final,'image':img_final,'observedName':title,'method':method,'sha256':digest,'status':'review_required','rightsConfirmed':False,'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}

def failure(attempts, error, now=None):
    if isinstance(error, Retry) and attempts<5:
        return {"status":"retry","reason":str(error),"nextRetry":(time.time() if now is None else now)+max(error.retry_after,min(86400,900*2**min(attempts,6)))}
    return {"status":"hold","reason":str(error)}

def checkpoint_identity(p):
    return {k:p.get(k) for k in ('id','brand','name','volume','listingUrl','officialUrl')}

def run_locked(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    if not args.seed and not args.effective: raise SystemExit('full collection requires effective search index')
    photos=read(repo/'src/data/officialProductPhotos.json'); rows=read(repo/'src/data/retailRoutineLookup.json'); policy=read(Path(args.policy))
    if args.effective: rows=read(Path(args.effective))
    if len({str(x['id']) for x in rows})!=len(rows): raise SystemExit('duplicate input IDs')
    state=read(out/'state.json',{}); seen_urls=set(photos.values())|{x['image'] for x in rows if x.get('image')}; seen_hashes=set()
    ledger=read(Path(args.ledger),{}).get('records',{}) if args.ledger else {}
    cached_ids=set()
    for p in rows:
        key=str(p['id']); cached=ledger.get(key,{})
        if (cached.get('id')==key and all(cached.get(k)==p.get(k) for k in ('name','volume','listingUrl'))
            and cached.get('binaryHashVerified') is True and cached.get('image')
            and re.fullmatch(r'[a-f0-9]{64}',cached.get('sha256',''))):
            cached_ids.add(key); seen_urls.add(cached['image']); seen_hashes.add(cached['sha256'])
    # No manual per-brand approval flag: known official hosts can enter the queue.
    # Fetcher still enforces robots, redirects, HTTPS, throttling and host limits.
    if not args.seed: rows=[p for p in rows if collection_source(p,policy)]
    # Resume only matching product identities; never reuse stale SKU evidence.
    current={str(p['id']):p for p in rows}
    for k,v in list(state.items()):
        p=current.get(k)
        if p is not None and v.get('identity')!=checkpoint_identity(p):
            del state[k]
            continue
        if p is not None and v.get('status')=='review_required': seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
    rank={id:i for i,id in enumerate(PR465)}; rows.sort(key=lambda p:(rank.get(p['id'],len(rank)),str(p['id'])))
    if args.seed: rows=[p for p in rows if p['id'] in rank]
    fetch=Fetcher(); count=0
    for p in rows:
        k=str(p['id']); prev=state.get(k,{})
        if k in cached_ids or photos.get(k) or p.get('image') or prev.get('status')=='review_required': continue
        if prev.get('status')=='hold' and not args.revisit_holds: continue
        if prev.get('nextRetry',0)>time.time(): continue
        if count>=args.limit: break
        count+=1; attempts=prev.get('attempts',0)+1
        try:
            v=collect(p,policy,fetch,seen_urls,seen_hashes); seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
        except (Retry, Hold) as e: v=failure(attempts,e)
        except (ValueError, TypeError, KeyError) as e: v={'status':'hold','reason':'invalid_record_or_metadata:'+type(e).__name__}
        v['attempts']=attempts; v['identity']=checkpoint_identity(p); state[k]=v; atomic(out/'state.json',state)
    atomic(out/'state.json',state)
    atomic(out/'report.json',{'attempted':count,'cachedVerifiedIds':len(cached_ids),'collectionEligibleRows':len(rows),'statuses':dict(Counter(v['status'] for v in state.values())),'candidates':[v for v in state.values() if v['status']=='review_required']})

def run(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    out.mkdir(parents=True,exist_ok=True)
    with (out/'run.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: raise SystemExit('another collector holds staging lock')
        run_locked(args)

if __name__=='__main__':
    a=argparse.ArgumentParser(); a.add_argument('--repo',required=True); a.add_argument('--out',required=True); a.add_argument('--policy',required=True); a.add_argument('--effective'); a.add_argument('--limit',type=int,default=60); a.add_argument('--ledger'); a.add_argument('--seed',action='store_true'); a.add_argument('--revisit-holds',action='store_true'); run(a.parse_args())
, '', s)
    k=norm(VOL.sub('',s))
    for b in sorted([norm(p.get('brand','')),norm(p.get('brandAlias',''))],key=len,reverse=True):
        if b and k.startswith(b): return k[len(b):]
    return k

def match(p,title,size=''):
    expected=volumes(p.get('volume','')); observed=volumes(title)|volumes(size)
    if len(expected)!=1 or observed!=expected: raise Hold('volume_missing_or_mismatch')
    if re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|본품\s*\+|리필',title,re.I) and not re.search(r'세트|기획|증정|리필',p['name']): raise Hold('bundle_or_variant')
    keys={namekey(n,p) for n in [p['name'],*(p.get('aliases') or [])]}
    if namekey(title,p) not in keys: raise Hold('name_mismatch')

def host(url): return (urlsplit(url).hostname or '').lower()
def allowed(url,hosts):
    s=urlsplit(url)
    return s.scheme=='https' and not s.username and not s.password and s.port in (None,443) and host(url) in hosts

def page_key(url):
    s=urlsplit(url); q=parse_qs(s.query); m=re.match(r'^/product/[^/]+/(\d+)(?:/|$)',s.path)
    sku=m.group(1) if m else next((q[k][0] for k in ['product_no','goodsNo','branduid'] if q.get(k)),None)
    return (re.sub(r'^(www|m)\.','',host(url)),sku or s.path+'?'+s.query)

class Parser(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.meta={}; self.ld=[]; self.capture=False; self.buf=[]; self.canonical=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta': self.meta.setdefault(a.get('property') or a.get('name'),a.get('content',''))
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a.get('href')
        if tag=='script' and a.get('type','').lower()=='application/ld+json': self.capture=True; self.buf=[]
    def handle_data(self,d):
        if self.capture: self.buf.append(d)
    def handle_endtag(self,tag):
        if tag=='script' and self.capture:
            self.capture=False
            try: self.ld.append(json.loads(''.join(self.buf)))
            except ValueError: pass

def nodes(v):
    if isinstance(v,list):
        for x in v: yield from nodes(x)
    elif isinstance(v,dict):
        yield v
        for k in ('@graph','mainEntity'): yield from nodes(v.get(k))

def candidate(p,html,url):
    h=Parser(); h.feed(html)
    if h.canonical and page_key(urljoin(url,h.canonical))!=page_key(url): raise Hold('canonical_mismatch')
    products=[n for n in nodes(h.ld) if 'Product' in ([n.get('@type')] if isinstance(n.get('@type'),str) else (n.get('@type') or []))]
    found=[]
    for n in products:
        if n.get('url') and page_key(urljoin(url,n['url']))!=page_key(url): continue
        try: match(p,n.get('name',''),n.get('size',''))
        except Hold: continue
        images=n.get('image',[]); images=images if isinstance(images,list) else [images]
        if images:
            img=images[0]; img=img.get('url') or img.get('contentUrl') if isinstance(img,dict) else img
            if isinstance(img,str) and img: found.append((urljoin(url,img),n['name'],'jsonld_product'))
    if len(set(found))==1: return found[0]
    if products: raise Hold('product_identity_or_image_ambiguous')
    title=h.meta.get('og:title',''); img=h.meta.get('og:image','')
    match(p,title)
    if not img: raise Hold('no_representative_image')
    return (urljoin(url,img),title,'og_manual_review')

class Redirect(HTTPRedirectHandler):
    def __init__(self,hosts): self.hosts=hosts
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl,self.hosts): raise Hold('redirect_not_allowed')
        raise Hold('redirect_requires_explicit_review')

class Fetcher:
    def __init__(self): self.last={}; self.robots={}
    def raw(self,url,hosts,limit):
        if not allowed(url,hosts): raise Hold('host_not_approved')
        h=host(url); time.sleep(max(0,2-(time.monotonic()-self.last.get(h,0)))); self.last[h]=time.monotonic()
        try:
            with build_opener(Redirect(hosts)).open(Request(url,headers={'User-Agent':UA}),timeout=15) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise Hold('response_too_large')
                return data,r.headers.get_content_type(),r.geturl()
        except HTTPError as e:
            if e.code in (408,429,500,502,503,504): raise Retry('http_'+str(e.code),retry_delay(e.headers.get('Retry-After'))) from e
            raise Hold('http_'+str(e.code)) from e
        except (URLError,TimeoutError,OSError) as e: raise Retry(type(e).__name__) from e
    def get(self,url,hosts,limit):
        h=host(url)
        if not allowed(url,hosts): raise Hold('host_not_approved')
        if h not in self.robots:
            try: b,_,_=self.raw('https://'+h+'/robots.txt',hosts,500_000)
            except Hold as e:
                if str(e)!='http_404': raise
                b=b'User-agent: *\nDisallow:'
            rp=RobotFileParser(); rp.parse(b.decode('utf-8','replace').splitlines()); self.robots[h]=rp
        if not self.robots[h].can_fetch(UA,url): raise Hold('robots_disallowed')
        return self.raw(url,hosts,limit)

def inspect_image(data,ctype):
    if ctype not in ('image/jpeg','image/png','image/webp'): raise Hold('invalid_content_type')
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or min(im.size)<120 or max(im.size)>6000 or im.width*im.height>20_000_000: raise Hold('image_size_or_format')
            if im.format != {'image/jpeg':'JPEG','image/png':'PNG','image/webp':'WEBP'}[ctype]: raise Hold('image_mime_mismatch')
            im.verify()
        with Image.open(io.BytesIO(data)) as im: im.load()
    except Hold: raise
    except Exception as e: raise Hold('image_decode_failed') from e
    return hashlib.sha256(data).hexdigest()

def collection_source(p,policy):
    cfg=policy.get(p.get('brand')) or {}
    if cfg.get('collectionAccessDenied') is True: return None
    hosts=set(cfg.get('page_hosts',[]))
    url=(cfg.get('product_urls') or {}).get(p['id']) or p.get('officialUrl') or p.get('listingUrl')
    try: return url if url and allowed(url,hosts) else None
    except (ValueError,TypeError): return None

def collect(p,policy,fetch,seen_urls,seen_hashes):
    cfg=policy.get(p['brand']) or {}; hosts=set(cfg.get('page_hosts',[])); cdns=set(cfg.get('image_hosts',[]))|hosts
    url=collection_source(p,policy)
    if not url: raise Hold('official_source_needed_or_access_denied')
    html,ctype,final=fetch.get(url,hosts,MAX_HTML)
    if page_key(final)!=page_key(url) or ctype not in ('text/html','application/xhtml+xml'): raise Hold('page_redirect_or_type')
    img,title,method=candidate(p,html.decode('utf-8','replace'),final)
    if BAD.search(img) or not allowed(img,cdns): raise Hold('image_host_or_placeholder')
    if img in seen_urls: raise Hold('duplicate_image_review')
    data,ctype,img_final=fetch.get(img,cdns,MAX_IMG)
    if BAD.search(img_final): raise Hold('placeholder_redirect')
    digest=inspect_image(data,ctype)
    if img in seen_urls or img_final in seen_urls or digest in seen_hashes: raise Hold('duplicate_image_review')
    return {'id':p['id'],'name':p['name'],'volume':p['volume'],'brand':p['brand'],'page':final,'image':img_final,'observedName':title,'method':method,'sha256':digest,'status':'review_required','rightsConfirmed':False,'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}

def failure(attempts, error, now=None):
    if isinstance(error, Retry) and attempts<5:
        return {"status":"retry","reason":str(error),"nextRetry":(time.time() if now is None else now)+max(error.retry_after,min(86400,900*2**min(attempts,6)))}
    return {"status":"hold","reason":str(error)}

def checkpoint_identity(p):
    return {k:p.get(k) for k in ('id','brand','name','volume','listingUrl','officialUrl')}

def run_locked(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    if not args.seed and not args.effective: raise SystemExit('full collection requires effective search index')
    photos=read(repo/'src/data/officialProductPhotos.json'); rows=read(repo/'src/data/retailRoutineLookup.json'); policy=read(Path(args.policy))
    if args.effective: rows=read(Path(args.effective))
    if len({str(x['id']) for x in rows})!=len(rows): raise SystemExit('duplicate input IDs')
    state=read(out/'state.json',{}); seen_urls=set(photos.values())|{x['image'] for x in rows if x.get('image')}; seen_hashes=set()
    ledger=read(Path(args.ledger),{}).get('records',{}) if args.ledger else {}
    cached_ids=set()
    for p in rows:
        key=str(p['id']); cached=ledger.get(key,{})
        if (cached.get('id')==key and all(cached.get(k)==p.get(k) for k in ('name','volume','listingUrl'))
            and cached.get('binaryHashVerified') is True and cached.get('image')
            and re.fullmatch(r'[a-f0-9]{64}',cached.get('sha256',''))):
            cached_ids.add(key); seen_urls.add(cached['image']); seen_hashes.add(cached['sha256'])
    # No manual per-brand approval flag: known official hosts can enter the queue.
    # Fetcher still enforces robots, redirects, HTTPS, throttling and host limits.
    if not args.seed: rows=[p for p in rows if collection_source(p,policy)]
    # Resume only matching product identities; never reuse stale SKU evidence.
    current={str(p['id']):p for p in rows}
    for k,v in list(state.items()):
        p=current.get(k)
        if p is not None and v.get('identity')!=checkpoint_identity(p):
            del state[k]
            continue
        if p is not None and v.get('status')=='review_required': seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
    rank={id:i for i,id in enumerate(PR465)}; rows.sort(key=lambda p:(rank.get(p['id'],len(rank)),str(p['id'])))
    if args.seed: rows=[p for p in rows if p['id'] in rank]
    fetch=Fetcher(); count=0
    for p in rows:
        k=str(p['id']); prev=state.get(k,{})
        if k in cached_ids or photos.get(k) or p.get('image') or prev.get('status')=='review_required': continue
        if prev.get('status')=='hold' and not args.revisit_holds: continue
        if prev.get('nextRetry',0)>time.time(): continue
        if count>=args.limit: break
        count+=1; attempts=prev.get('attempts',0)+1
        try:
            v=collect(p,policy,fetch,seen_urls,seen_hashes); seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
        except (Retry, Hold) as e: v=failure(attempts,e)
        except (ValueError, TypeError, KeyError) as e: v={'status':'hold','reason':'invalid_record_or_metadata:'+type(e).__name__}
        v['attempts']=attempts; v['identity']=checkpoint_identity(p); state[k]=v; atomic(out/'state.json',state)
    atomic(out/'state.json',state)
    atomic(out/'report.json',{'attempted':count,'cachedVerifiedIds':len(cached_ids),'collectionEligibleRows':len(rows),'statuses':dict(Counter(v['status'] for v in state.values())),'candidates':[v for v in state.values() if v['status']=='review_required']})

def run(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    out.mkdir(parents=True,exist_ok=True)
    with (out/'run.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: raise SystemExit('another collector holds staging lock')
        run_locked(args)

if __name__=='__main__':
    a=argparse.ArgumentParser(); a.add_argument('--repo',required=True); a.add_argument('--out',required=True); a.add_argument('--policy',required=True); a.add_argument('--effective'); a.add_argument('--limit',type=int,default=60); a.add_argument('--ledger'); a.add_argument('--seed',action='store_true'); a.add_argument('--revisit-holds',action='store_true'); run(a.parse_args())
