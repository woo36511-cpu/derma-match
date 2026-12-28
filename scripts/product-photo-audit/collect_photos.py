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
class Hold(Exception):
    def __init__(self, reason, evidence=None):
        super().__init__(reason); self.evidence=evidence or {}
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
def merryplanet_sku50(p):
    # Official product 50 labels the same 250ml toner with a longer marketing title.
    # Evidence: https://merryplanet.co.kr/product/detail.html?product_no=50
    url=p.get('listingUrl') or p.get('officialUrl') or ''
    return (p.get('id')=='listed:22a9bfd13edc7a9da63e2d16' and p.get('brand')=='메리플래닛'
        and norm(p.get('name',''))==norm('메리플래닛 멜로우 LHA 토너')
        and allowed(url,{'merryplanet.co.kr'}) and explicit_sku(url)=='50')

# Scoped aliases and gallery choices verified on the two official Biodance SKU pages.
BIODANCE_GALLERY={
    'listed:7bd669ad8aa31d63ecd38075':('265','바이오던스 콜라겐 겔 토너 패드','60매','[5초 모닝팩]','https://www.biodance.co.kr/web/product/small/202606/c78c4867aa12efb5ecb893697a798929.png'),
    'listed:eb43b208f1bdc9c46fc270fc':('671','바이오던스 리프레싱 씨 켈프 세럼','30ml','[다시마 진정강화]','https://www.biodance.co.kr/web/product/small/202607/f13dc084fc957e7e3da25fc557668d7c.png'),
}
def biodance_gallery(p):
    record=BIODANCE_GALLERY.get(p.get('id'))
    url=p.get('listingUrl') or p.get('officialUrl') or ''
    if (record and p.get('brand')=='바이오던스' and norm(p.get('name',''))==norm(record[1])
        and allowed(url,{'www.biodance.co.kr'}) and explicit_sku(url)==record[0]):
        return record
    return None

def namekey(s,p):
    s=unicodedata.normalize('NFKC',str(s))
    if p.get('brand')=='맥스클리닉':
        s=re.sub(r'^\s*\[만족도 1위/기미잡티 케어\]\s*','',s)
    if p.get('brand')=='그레이멜린':
        s=re.sub(r'\s*\[(?:집중진정|수분진정|보습진정|긴급진정|탄력충전|수분보습|미백광채|모공탄력|장벽강화|쌀알결광|영양보습|피지조절|매끈탄력|탄력케어|진정장벽|미백윤기|밸런스케어|매끈결광|탄력영양)\]\s*$', '', s)
    if merryplanet_sku50(p) and norm(VOL.sub('',s))==norm('merryplanet 메리플래닛 멜로우 비건화장품 LHA 토너'):
        s='메리플래닛 멜로우 LHA 토너'
    gallery=biodance_gallery(p)
    if gallery and s.strip().startswith(gallery[3]):
        s=s.strip()[len(gallery[3]):]
    k=norm(VOL.sub('',s))
    for b in sorted([norm(p.get('brand','')),norm(p.get('brandAlias',''))],key=len,reverse=True):
        if b and k.startswith(b): return k[len(b):]
    return k

def explicit_non_single_offer(title):
    # A product title containing "double collagen" or SPF50+ is not a bundle.
    # Only reject explicit offer/package markers; do not alter the catalog row.
    title=unicodedata.normalize('NFKC',str(title or ''))
    return bool(re.search(r'세트|증정|기획|묶음|리필|(?<!\d)1\s*\+\s*1(?!\d)|\d+(?:\.\d+)?\s*(?:ml|g)\s*[x×*]\s*(?:[2-9]|\d{2,})(?!\d)|(?:^|[\s,(])(?:[2-9]|\d{2,})\s*(?:개|입|병)(?=$|[\s,)/\]])',title,re.I))

def catalog_title_volume(p):
    # Use a single explicit ml/g in the catalog title only as comparison evidence.
    # Do not change the stored product volume. Retailer candidates may use this
    # only after an exact per-product source registration and strict observed-size match.
    title=p.get('name') or ''
    if p.get('volume') or re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|본품\s*\+|리필|묶음|더블',title,re.I): return set()
    sizes=volumes(title)
    return sizes if len(sizes)==1 and next(iter(sizes))[1] in ('ml','g') else set()

def expected_volume(p,relaxed=False):
    return volumes(p.get('volume','')) or (catalog_title_volume(p) if relaxed else set())

def match(p,title,size='',allow_missing_volume=False,allow_unrecorded_volume=False):
    if explicit_non_single_offer(p.get('name')) or explicit_non_single_offer(title): raise Hold('bundle_or_variant')
    # Thumbnail identity is product/variant identity, not pack capacity.
    # Size is retained as catalog metadata, never required to identify a
    # representative single-product photo. Explicit bundle checks remain.
    if re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|본품\s*\+|리필',title,re.I) and not re.search(r'세트|기획|증정|리필',p['name']): raise Hold('bundle_or_variant')
    keys={namekey(n,p) for n in [p['name'],*(p.get('aliases') or [])]}-{''}
    if namekey(title,p) not in keys: raise Hold('name_mismatch')

def strip_offer_markers(title):
    raw=unicodedata.normalize('NFKC',str(title or ''))
    if re.search(r'증정|리필|본품\s*\+',raw,re.I): return None
    marker=r'(?:1\s*\+\s*1|기획\s*세트|기획|묶음|세트)'
    clean=re.sub(r'^\s*(?:\[\s*'+marker+r'\s*\]|\(\s*'+marker+r'\s*\)|'+marker+r'\s+)\s*','',raw)
    clean=re.sub(r'\s*(?:\[\s*'+marker+r'\s*\]|\(\s*'+marker+r'\s*\)|'+marker+r')\s*$','',clean)
    clean=re.sub(r'(?i)(\d+(?:\.\d+)?\s*(?:ml|g))\s*[x×*]\s*(?:[2-9]|\d{2,})\s*$',r'\1',clean)
    clean=re.sub(r'[\s,]+\s*(?:[2-9]|\d{2,})\s*(?:개|입|병)\s*$','',clean)
    if raw==clean or explicit_non_single_offer(clean): return None
    if re.search(r'\+|/|&|\b(?:and|with)\b',clean,re.I): return None
    return clean

def photo_offer_product(p):
    """Comparison-only projection of an effective catalog row; never mutate its identity."""
    if not explicit_non_single_offer(p.get('name')): return p
    clean=strip_offer_markers(p.get('name'))
    if not clean or not namekey(clean,p): return None
    return {**p,'name':clean,'aliases':[]}

def same_item_offer_title(p,title,size=''):
    if not explicit_non_single_offer(title) or explicit_non_single_offer(p.get('name')): return None
    clean=strip_offer_markers(title)
    if not clean: return None
    try: match(p,clean,size)
    except Hold: return None
    return clean

def match_photo_page(p,title,size='',allow_missing_volume=False,allow_unrecorded_volume=False,offer_review=False):
    if offer_review and same_item_offer_title(p,title,size) is not None:
        return
    match(p,title,size,allow_missing_volume,allow_unrecorded_volume)

def host(url): return (urlsplit(url).hostname or '').lower()
def allowed(url,hosts):
    s=urlsplit(url)
    return s.scheme=='https' and not s.username and not s.password and s.port in (None,443) and host(url) in hosts

def encoded_url(url):
    s=urlsplit(url)
    return urlunsplit((s.scheme,s.netloc,quote(s.path,safe="/%:@!$&'()*+,;=-._~"),quote(s.query,safe="%=&?/:+;,@!$'()*-._~"),''))

def explicit_sku(url):
    s=urlsplit(encoded_url(url)); q=parse_qs(s.query)
    m=re.match(r'^/product/(?:[^/]+/)?(\d+)(?:/|$)',s.path)
    candidates={m.group(1)} if m else set()
    for k in ('product_no','goodsNo','branduid'):
        candidates.update(x for x in q.get(k,[]) if re.fullmatch(r'\d+',x))
    if re.fullmatch(r'/goods/goods/view/?',s.path): candidates.update(x for x in q.get('no',[]) if re.fullmatch(r'\d+',x))
    return next(iter(candidates)) if len(candidates)==1 else None

def exact_registered_sku(p,url):
    # Same host and same unambiguous SKU, not a name-only or cross-store match.
    sku=explicit_sku(url)
    if not sku or not allowed(url,{host(url)}): return False
    for original in (p.get('officialUrl'),p.get('listingUrl')):
        if original and allowed(original,{host(url)}) and explicit_sku(original)==sku: return True
    return False

def page_key(url):
    s=urlsplit(encoded_url(url)); sku=explicit_sku(url)
    domain=re.sub(r'^(www|m)\.','',host(url))
    # Verified same Korean storefront (NNB Lab, same operator and product 1074).
    # Compare explicit SKU metadata only; this does NOT add any network host permission.
    if sku and domain in ('maxclinic.com','maxclinic.co.kr'):
        domain='maxclinic.com'
    # Same LINDSAY operator and exact SKU 2332 confirmed on both storefronts.
    # Metadata comparison only; does not grant permission to fetch the alternate domain.
    if sku and domain in ('lindsayshop.com','lindsay.co.kr'):
        domain='lindsayshop.com'
    return (domain,sku or s.path+'?'+s.query)

class Parser(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.meta={}; self.ld=[]; self.capture=False; self.buf=[]; self.canonical=None; self.row=None; self.cell=None; self.fields={}; self.images=set()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='img':
            self.images.update(a[k] for k in ('src','data-src','data-original') if a.get(k))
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

def candidate(p,html,url,allow_missing_volume=False):
    h=Parser(); h.feed(html)
    if h.canonical and page_key(urljoin(url,h.canonical))!=page_key(url):
        canonical=urljoin(url,h.canonical)
        raise Hold('canonical_mismatch',{'requestedPageKey':list(page_key(url)),'canonicalHost':host(canonical),'canonicalPath':urlsplit(canonical).path,'canonicalSku':explicit_sku(canonical)})
    products=[n for n in nodes(h.ld) if 'Product' in ([n.get('@type')] if isinstance(n.get('@type'),str) else (n.get('@type') or []))]
    found=[]; eligible=[]; mismatched_sku=False
    offer_review=exact_registered_sku(p,url) or url in (p.get('officialUrl'),p.get('listingUrl'))
    names=h.fields.get('상품명',set())
    sizes=set().union(*(h.fields.get(k,set()) for k in ('용량','내용물의용량','내용물의용량또는중량','용량또는중량')))
    size=' '.join(sorted(sizes))
    for n in products:
        if n.get('url') and page_key(urljoin(url,n['url']))!=page_key(url):
            mismatched_sku=True; continue
        eligible.append(n)
        try: match_photo_page(p,n.get('name',''),str(n.get('size') or '')+' '+size,offer_review=offer_review)
        except Hold: continue
        images=n.get('image',[]); images=images if isinstance(images,list) else [images]
        if images:
            img=images[0]; img=img.get('url') or img.get('contentUrl') if isinstance(img,dict) else img
            if isinstance(img,str) and img:
                missing=not p.get('volume') or not (volumes(n.get('name',''))|volumes(str(n.get('size') or '')+' '+size))
                found.append((urljoin(url,img),n['name'],'jsonld_product_volume_pending' if missing else 'jsonld_product'))
    if len(set(found))==1: return found[0]
    if len(set(found))>1: raise Hold('product_identity_or_image_ambiguous')
    # Fallback only to a unique explicitly labelled product name.
    # Never override an explicit conflicting product SKU or contradictory product name.
    if len(names)==1 and not mismatched_sku and len(eligible)<=1:
        title=next(iter(names)); img=h.meta.get('og:image','')
        if eligible:
            n=eligible[0]
            if re.search(r'\d+\s*(?:[x×*+]|입)|세트|기획|증정|리필',str(n.get('name','')),re.I): raise Hold('bundle_or_variant')
            if namekey(n.get('name',''),p)!=namekey(title,p): raise Hold('product_identity_or_image_ambiguous')
        match(p,title,size)
        if img: return (urljoin(url,img),title,'labelled_product_og_volume_pending' if not p.get('volume') or not (volumes(title)|volumes(size)) else 'labelled_product_og_review')
    if products: raise Hold('product_identity_or_image_ambiguous')
    title=h.meta.get('og:title',''); img=h.meta.get('og:image','')
    match_photo_page(p,title,size,offer_review=offer_review)
    if not img: raise Hold('no_representative_image')
    return (urljoin(url,img),title,'og_volume_pending' if not p.get('volume') or not (volumes(title)|volumes(size)) else 'og_manual_review')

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
        if not self.robots[h].can_fetch(UA,encoded_url(url)): raise Hold('robots_disallowed')
        return self.raw(url,hosts,limit)

def inspect_image(data,ctype,allow_mime_mismatch=False):
    if ctype not in ('image/jpeg','image/png','image/webp'): raise Hold('invalid_content_type')
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or min(im.size)<120 or max(im.size)>6000 or im.width*im.height>20_000_000: raise Hold('image_size_or_format')
            if im.format != {'image/jpeg':'JPEG','image/png':'PNG','image/webp':'WEBP'}[ctype] and not allow_mime_mismatch: raise Hold('image_mime_mismatch')
            im.verify()
        with Image.open(io.BytesIO(data)) as im: im.load()
    except Hold: raise
    except Exception as e: raise Hold('image_decode_failed') from e
    return hashlib.sha256(data).hexdigest()

def gtin_key(value):
    v=str(value or '')
    if not re.fullmatch(r'(?:\d{8}|\d{12}|\d{13}|\d{14})',v): return None
    if (sum(int(n)*(3 if i%2==0 else 1) for i,n in enumerate(reversed(v[:-1])))+int(v[-1]))%10: return None
    return v.zfill(14)

def retailer_config(p,policy):
    # No domain-wide retailer trust. A reviewed, exact per-product record is required.
    e=(policy.get('__retailer_products__') or {}).get(str(p['id']))
    if not isinstance(e,dict) or e.get('accessAllowed') is not True or e.get('collectionAccessDenied') or e.get('publicationAllowed') is True: return None
    if e.get('sourceType') not in ('authorized_distributor','retailer','affiliate_asset'): return None
    if e.get('identity')!=checkpoint_identity(p) or (e.get('gtin') is not None and not gtin_key(e.get('gtin'))): return None
    if not p.get('brand') or not all(isinstance(e.get(k),str) and e[k].strip() for k in ('accessEvidence','identityEvidence','checkedAt','page')): return None
    urls=e.get('image_urls')
    if not isinstance(urls,list) or not urls or not all(isinstance(u,str) for u in urls): return None
    try:
        if not all(allowed(u,{host(u)}) and host(u) for u in [e['page'],*urls,e['accessEvidence'],e['identityEvidence']]): return None
    except (ValueError,TypeError): return None
    return {**e,'page_hosts':[host(e['page'])],'image_hosts':sorted({host(u) for u in urls})}

def retailer_candidate(p,html,url,cfg):
    if encoded_url(url)!=encoded_url(cfg['page']): raise Hold('retailer_sku_mismatch')
    h=Parser(); h.feed(html)
    if h.canonical and encoded_url(urljoin(url,h.canonical))!=encoded_url(url): raise Hold('retailer_canonical_mismatch')
    products=[n for n in nodes(h.ld) if 'Product' in ([n.get('@type')] if isinstance(n.get('@type'),str) else (n.get('@type') or []))]
    # Unique structured product plus matching brand/name; barcode is optional source evidence.
    if len(products)!=1: raise Hold('retailer_identity_ambiguous')
    n=products[0]
    # The exact reviewed page was already fetched. A missing structured URL is
    # not a second SKU requirement; an explicitly conflicting URL still blocks.
    if n.get('url') is not None and (not isinstance(n['url'],str) or not n['url'].strip() or encoded_url(urljoin(url,n['url']))!=encoded_url(url)): raise Hold('retailer_sku_mismatch')
    brand=n.get('brand'); brand=brand.get('name') if isinstance(brand,dict) else brand
    if not brand or norm(brand) not in {norm(p.get('brand','')),norm(p.get('brandAlias',''))}: raise Hold('retailer_brand_mismatch')
    barcodes=[n[k] for k in ('gtin','gtin8','gtin12','gtin13','gtin14') if n.get(k)]
    expected_gtin=gtin_key(cfg.get('gtin'))
    if expected_gtin and any(gtin_key(x)!=expected_gtin for x in barcodes): raise Hold('retailer_gtin_mismatch')
    title=n.get('name','')
    size=str(n.get('size') or '')
    # Size metadata is optional for a representative photo. Keep exact registered
    # source identity, brand and product name checks; never alter catalog identity.
    inferred=catalog_title_volume(p)
    match_product=p
    if inferred:
        amount,unit=next(iter(inferred))
        match_product={**p,'volume':f'{amount:g}{unit}'}
    same_offer=same_item_offer_title(match_product,title,size) is not None
    # The sale offer is not the photo. No visual approval is inferred.
    match_photo_page(match_product,title,size,allow_missing_volume=False,offer_review=True)
    images=n.get('image',[]); images=images if isinstance(images,list) else [images]
    if not images: raise Hold('no_representative_image')
    image=images[0]; image=image.get('url') or image.get('contentUrl') if isinstance(image,dict) else image
    if not isinstance(image,str) or not image: raise Hold('no_representative_image')
    method='retailer_gtin_jsonld_review' if expected_gtin and barcodes else 'retailer_identity_jsonld_review'
    if same_offer: method='retailer_same_item_offer_review'
    if inferred: method+='_volume_pending'
    return urljoin(url,image),title,method

def independent_retailer_config(p,policy):
    """Allow separately verified sources without accessing the denied origin."""
    retailer=retailer_config(p,policy)
    if not retailer: return None
    cfg=policy.get(p.get('brand')) or {}
    if not cfg.get('collectionAccessDenied'): return retailer
    denied=set(cfg.get('page_hosts',[]))|set(cfg.get('image_hosts',[]))|set(cfg.get('image_path_prefixes',{}))
    try:
        if cfg.get('officialSource'): denied.add(host(cfg['officialSource']))
        if p.get('officialUrl'): denied.add(host(p['officialUrl']))
        denied={h.lower().removeprefix('www.') for h in denied if h}
        if not denied: return None
        def overlaps(h):
            h=h.lower().removeprefix('www.')
            return any(h==d or h.endswith('.'+d) or d.endswith('.'+h) for d in denied)
        if any(overlaps(h) for h in retailer['page_hosts']+retailer['image_hosts']): return None
    except (ValueError,TypeError,AttributeError): return None
    return retailer

def reviewed_title_source_product(p,cfg,url):
    """Strict per-ID official-page comparison; never change catalog identity.
    A reviewed title and live product page must independently agree on the
    product name; package capacity is irrelevant to the image.
    This does not grant access to a new host or approve an image.
    """
    record=(cfg.get('reviewed_title_sources') or {}).get(str(p['id']))
    if not isinstance(record,dict) or record.get('identity')!=checkpoint_identity(p):
        return None
    if record.get('page')!=url or record.get('sourceMarket')!='KR':
        return None
    if not allowed(url,set(cfg.get('page_hosts',[]))): return None
    title=unicodedata.normalize('NFKC',str(p.get('name') or ''))
    official=record.get('officialTitle') or ''
    if explicit_non_single_offer(title) or explicit_non_single_offer(official): return None
    clean=re.sub(r',\s*1\s*개(?=\s*,|\s*$)','',title).strip()
    if not namekey(clean,p) or namekey(clean,p)!=namekey(official,p): return None
    expected=volumes(clean)|volumes(p.get('volume',''))
    # Maintain legacy optional comparison metadata, not a size gate.
    size=p.get('volume')
    if not size and len(expected)==1:
        number,unit=next(iter(expected))
        size=f'{number:g}{unit}'
    return {**p,'name':clean,'volume':size,'aliases':[]}

def collection_source(p,policy):
    if photo_offer_product(p) is None: return None
    cfg=policy.get(p.get('brand')) or {}
    if str(p['id']) in (policy.get('__reviewed_search_override__') or []):
        alternate=independent_retailer_config(p,policy)
        return alternate['page'] if alternate else None
    if cfg.get('collectionAccessDenied') is True:
        alternate=independent_retailer_config(p,policy)
        return alternate['page'] if alternate else None
    hosts=set(cfg.get('page_hosts',[]))
    # An explicit reviewed override is authoritative; never silently bypass it.
    override=(cfg.get('product_urls') or {}).get(p['id'])
    if override:
        if str(p['id']) in (cfg.get('reviewed_title_sources') or {}) and reviewed_title_source_product(p,cfg,override) is None: return None
        try: return override if allowed(override,hosts) else None
        except (ValueError,TypeError): return None
    # An unapproved legacy official URL must not mask an already approved
    # exact product listing. No new host or cross-product inference is allowed.
    for url in (p.get('officialUrl'),p.get('listingUrl')):
        try:
            if url and allowed(url,hosts): return url
        except (ValueError,TypeError): continue
    retailer=retailer_config(p,policy)
    return retailer['page'] if retailer else None

def reuse_reviewed_search_sources(rows,policy,research_doc,allow_existing=False):
    """Import only explicitly reviewed exact search sources into the existing
    retailer collection gate. Search previews never authorize access or posting.
    Preserve existing policy routes and keep known restricted assets blocked.
    """
    records=research_doc.get('records',[]) if isinstance(research_doc,dict) else []
    if not isinstance(records,list): return policy,[]
    def denied(r):
        status=str(r.get('status',''))
        return (status.startswith('restricted') or status=='explicit_source_restriction'
                or any(r.get(k) is True for k in ('reuseProhibited','collectionAccessDenied','takedownRequested')))
    def asset_key(u):
        try:
            if not isinstance(u,str) or not allowed(u,{host(u)}): return None
            return (host(u),urlsplit(u).path)
        except (ValueError,TypeError,AttributeError): return None
    blocked=set()
    blocked_hashes=set()
    for r in records:
        if not isinstance(r,dict) or not denied(r): continue
        blocked.update(k for k in (asset_key(r.get('page')),asset_key(r.get('image'))) if k)
        if r.get('sha256'): blocked_hashes.add(str(r['sha256']))
    current={str(p['id']):p for p in rows}
    existing=policy.get('__retailer_products__') or {}
    if not isinstance(existing,dict): return policy,[]
    choices={}
    for r in records:
        if not isinstance(r,dict) or r.get('status')!='collection_source_reviewed' or denied(r) or r.get('restriction'): continue
        if r.get('binaryHashVerified') is True: continue
        if not all(r.get(k) is True for k in ('directImageReviewed','productIdentityMatched','productIdentifiable')) or r.get('publicationAllowed') is not False: continue
        p=current.get(str(r.get('id','')))
        e=r.get('reviewedCollectionSource')
        if p is None or not isinstance(e,dict) or denied(e) or e.get('restriction'): continue
        if not allow_existing and (str(p['id']) in existing or collection_source(p,policy)): continue
        if e.get('page')!=r.get('page') or e.get('image_urls')!=[r.get('image')]: continue
        page,image=asset_key(r.get('page')),asset_key(r.get('image'))
        if not page or not image or page in blocked or image in blocked or str(r.get('sha256','')) in blocked_hashes: continue
        candidate={**policy,'__retailer_products__':{**existing,str(p['id']):e}}
        if allow_existing:
            candidate['__reviewed_search_override__']=[str(p['id'])]
        if not independent_retailer_config(p,candidate) or collection_source(p,candidate)!=e['page']: continue
        choices.setdefault(str(p['id']),{})[(e['page'],r['image'])]=e
    accepted={pid:next(iter(options.values())) for pid,options in choices.items() if len(options)==1}
    result={**policy,'__retailer_products__':{**existing,**accepted}} if accepted else policy
    if allow_existing and accepted:
        result={**result,'__reviewed_search_override__':sorted(accepted)}
    return result,sorted(accepted)

def alternative_attempt_key(url):
    # Query variations cannot reset the budget for a previously examined asset.
    return host(url)+urlsplit(url).path

def reviewed_search_alternative_policy(rows,policy,research_doc,state,approvals):
    """Build a separate review-only route. Do not replace existing collection
    policy, a current approval, or the old candidate after a failed fetch."""
    choices=[]
    for p in rows:
        key=str(p['id']); prev=state.get(key,{})
        if prev.get('status') not in ('review_required','hold','retry') or prev.get('auditOnly'): continue
        if prev.get('identity')!=checkpoint_identity(p) or prev.get('takedownRequested') or prev.get('reuseProhibited'): continue
        approval=approvals.get(key,{})
        # An unresolved visual-review receipt is not a publication approval.
        # Allow a separately verified alternative to enter collection only;
        # never modify the prior approval or admit a takedown/confirmed asset.
        if approval:
            if any(approval.get(f) is True for f in ('rightsConfirmed','publicationAllowed','takedownRequested','reuseProhibited','collectionAccessDenied')): continue
            rights=approval.get('rightsStatus')
            if rights!='prior_permission_needed_for_this_source' and not (approval.get('rightsConfirmed') is False and rights in (None,'unverified')): continue
        choices.append(p)
    alternate,ids=reuse_reviewed_search_sources(choices,policy,research_doc,allow_existing=True)
    selected=[]
    for p in choices:
        key=str(p['id'])
        if key not in ids: continue
        prev=state[key]; cfg=independent_retailer_config(p,alternate)
        if not cfg: continue
        page=cfg['page']; image=cfg['image_urls'][0]
        old_pages=[prev.get('attemptedSource'),prev.get('page')]
        old_images=[prev.get('image')]
        if approvals.get(key):
            old_pages.append(approvals[key].get('sourcePage'))
            old_images.append(approvals[key].get('image'))
        old_pages += [v.get('source') for v in prev.get('attemptHistory',[]) if isinstance(v,dict)]
        for v in prev.get('previousCandidates',[]):
            if isinstance(v,dict):
                old_pages.extend([v.get('page'),v.get('attemptedSource')]); old_images.append(v.get('image'))
        try:
            if alternative_attempt_key(page) in {alternative_attempt_key(u) for u in old_pages if u}: continue
            if alternative_attempt_key(image) in {alternative_attempt_key(u) for u in old_images if u}: continue
            # If an old origin was denied, don't use another route on that origin.
            if prev.get('reason') in ('robots_disallowed','http_403','http_401','redirect_not_allowed','redirect_requires_explicit_review') or approvals.get(key,{}).get('rightsStatus')=='prior_permission_needed_for_this_source':
                denied_hosts={host(u).lower().removeprefix('www.') for u in old_pages+old_images if u}
                new_hosts={host(u).lower().removeprefix('www.') for u in (page,image)}
                if any(h==d or h.endswith('.'+d) or d.endswith('.'+h) for h in new_hosts for d in denied_hosts): continue
            attempt=prev.get('alternativeAttempts',{}).get(alternative_attempt_key(page),{})
        except (ValueError,TypeError,AttributeError): continue
        if attempt and (attempt.get('status')!='retry' or attempt.get('attempts',0)>=5 or attempt.get('nextRetry',0)>time.time()): continue
        selected.append(key)
    return alternate,sorted(selected)

def record_alternative_attempt(previous,outcome,page):
    # Preserve the original candidate, health, and approval evidence after failure.
    # A successful independently collected replacement remains review_required.
    log=dict(previous.get('alternativeAttempts',{}))
    k=alternative_attempt_key(page)
    attempt=outcome.get('attempts',0)
    log[k]={'source':page,'status':outcome['status'],'reason':outcome.get('reason'),
            'attempts':attempt,'nextRetry':outcome.get('nextRetry',0),
            'image':outcome.get('image'),'sha256':outcome.get('sha256')}
    total=previous.get('totalAttempts',previous.get('attempts',0))+1
    if outcome['status']!='review_required':
        return {**previous,'alternativeAttempts':log,'totalAttempts':total}
    old={k:v for k,v in previous.items() if k not in ('alternativeAttempts','previousCandidates')}
    result={**outcome,'alternativeAttempts':log,'totalAttempts':total,
            'previousCandidates':[*previous.get('previousCandidates',[]),old]}
    for key in ('photoHealth','photoVisualDefect','attemptHistory'):
        if key in previous: result[key]=previous[key]
    return result

def reuse_reviewed_catalog_sources(rows,policy,sources):
    """Reuse verified per-product catalog source records for collection only.
    Never authorize a new host, override access restrictions or approve a photo.
    Keep effective search row identities unchanged.
    """
    result={**policy}
    linked=[]
    for p in rows:
        key=str(p['id'])
        cfg=result.get(p.get('brand')) or {}
        if cfg.get('collectionAccessDenied') or collection_source(p,result) or explicit_non_single_offer(p.get('name')): continue
        record=sources.get(key) if isinstance(sources,dict) else None
        if not isinstance(record,dict) or record.get('sourceMarket')!='KR' or record.get('formulaLookupId'): continue
        if not p.get('brand') or not p.get('listingUrl') or any(record.get(k)!=p.get(k) for k in ('name','brand','category','listingUrl')): continue
        # The exact reviewed product/source record is enough for discovery.
        # Package capacity cannot veto an otherwise identical product image.
        url=record.get('officialUrl')
        proof=record.get('identityReference')
        try:
            if not url or not proof or not allowed(proof,{host(proof)}) or not explicit_sku(url) or not allowed(url,set(cfg.get('page_hosts',[]))): continue
        except (ValueError,TypeError): continue
        existing=cfg.get('product_urls') or {}
        if key in existing: continue
        result[p['brand']]={**cfg,'product_urls':{**existing,key:url}}
        linked.append(key)
    return result,linked

def source_gap_report(rows,photos,policy,cached_ids):
    # Report actual effective search rows, not raw catalog counts.
    # A retailer listing URL is not evidence of an official brand domain.
    groups={}
    for p in rows:
        k=str(p['id'])
        if p.get('image') or photos.get(k) or k in cached_ids or collection_source(p,policy): continue
        brand=p.get('brand') or '(브랜드 미확인)'
        cfg=policy.get(brand) or {}
        g=groups.setdefault(brand,{'count':0,'officialUrlCandidates':{},'listingHosts':{},'samples':[],'accessDenied':bool(cfg.get('collectionAccessDenied')),'researchLane':'brand_identity_review' if not p.get('brand') else 'permitted_alternative' if cfg.get('collectionAccessDenied') else 'brand_source_discovery'})
        g['count']+=1
        for field,target in (('officialUrl','officialUrlCandidates'),('listingUrl','listingHosts')):
            try:
                u=p.get(field) or ''; h=host(u)
                if h and allowed(u,{h}):
                    g[target][h]=g[target].get(h,0)+1
            except (ValueError,TypeError): pass
        if len(g['samples'])<3:
            g['samples'].append({k:p.get(k) for k in ('id','name','volume','officialUrl','listingUrl')})
    return sorted(({'brand':brand,**g} for brand,g in groups.items()),key=lambda g:(-g['count'],g['brand']))

def source_discovery_plan(rows,photos,policy,cached_ids,expansion,directory):
    # Offline discovery only: a catalog record does not authorize any new host,
    # image use, cross-ID merge, or publication. No requests are made here.
    registry={}
    def add(brand,url,origin):
        try:
            h=host(url or '')
            if brand and h and allowed(url,{h}):
                registry.setdefault(norm(brand),{}).setdefault(h,set()).add(origin)
        except (ValueError,TypeError): pass
    if isinstance(expansion,dict) and expansion.get('market')=='KR' and expansion.get('provenance')=='official_listing_identity_only':
        for p in expansion.get('products',[]):
            if str(p.get('id','')).startswith('lookup:') and p.get('sourceMarket','KR')=='KR':
                add(p.get('brand'),p.get('officialUrl'),'official_expansion')
        for b in expansion.get('brands',{}).values():
            add(b.get('name'),b.get('officialCatalogUrl'),'official_expansion_brand')
    for b in directory if isinstance(directory,list) else []:
        add(b.get('brand'),b.get('catalogUrl'),'brand_directory')
    buckets={}
    for p in rows:
        key=str(p['id'])
        if p.get('image') or photos.get(key) or key in cached_ids or collection_source(p,policy): continue
        brand=p.get('brand') or ''
        if not brand or photo_offer_product(p) is None or (policy.get(brand) or {}).get('collectionAccessDenied'): continue
        candidates=registry.get(norm(brand),{})
        for field in ('officialUrl','listingUrl'):
            url=p.get(field)
            try:
                h=host(url or '')
                if h not in candidates or not allowed(url,{h}) or not explicit_sku(url): continue
            except (ValueError,TypeError): continue
            g=buckets.setdefault((brand,h),{'brand':brand,'host':h,'evidence':sorted(candidates[h]),'rows':{}})
            g['rows'][key]={'id':key,'name':p.get('name'),'volume':p.get('volume'),'sourceUrl':url}
            break
    groups=[{**g,'count':len(g['rows']),'rows':list(g['rows'].values()),
             'status':'access_and_identity_review_required','publicationAllowed':False}
            for g in buckets.values()]
    return sorted(groups,key=lambda g:(-g['count'],g['brand'],g['host']))

def source_research_queue(rows,photos,policy,cached_ids,expansion,ledger_doc,limit=60,recovery_ids=None):
    """Prepare actionable, bounded research tasks, not collection permissions.
    Includes missing rows without an official URL; reuses exact catalog hints
    and previous per-ID reference records without approving cross-ID images.
    """
    prior={}
    def remember(value, key=None):
        if isinstance(value,dict):
            ident=value.get('identity')
            pid=value.get('id') or (ident.get('id') if isinstance(ident,dict) else None)
            if not pid and isinstance(key,str) and (key.startswith(('listed:','lookup:')) or key.isdigit()):
                pid=key
            if pid is not None:
                for field in ('page','sourcePage','officialPage','alternativePage','sourceUrl','officialReference','image','referenceUrl',
                              'referencePage','referenceImage','alternativeImage','existingImage','originalImage',
                              'officialListingEvidence'):
                    url=value.get(field)
                    if isinstance(url,str) and url.startswith('https://'):
                        prior.setdefault(str(pid),set()).add(url)
                # Legacy and current research records store references under different keys.
                # Associate only explicit per-product reference fields, not arbitrary nested IDs.
                # Legacy records use plural page fields and image objects.
                # Only associate explicit reference fields within this product's
                # record; a nested reference with another ID cannot leak across.
                for field in ('officialPages','sourcePages','referenceUrls','alternativePages',
                              'images','referenceImages','alternativeImages','sourceReferences'):
                    entries=value.get(field)
                    if not isinstance(entries,list): continue
                    for ref in entries:
                        if isinstance(ref,str):
                            urls=[ref]
                        elif isinstance(ref,dict):
                            child=ref.get('identity')
                            ref_id=ref.get('id') or (child.get('id') if isinstance(child,dict) else None)
                            if ref_id is not None and str(ref_id)!=str(pid): continue
                            urls=[ref.get(k) for k in ('url','linkedUrl','page','image','sourcePage','referencePage','referenceImage')]
                        else:
                            continue
                        for url in urls:
                            if isinstance(url,str) and url.startswith('https://'):
                                prior.setdefault(str(pid),set()).add(url)
                original=value.get('originalCandidate')
                if isinstance(original,dict):
                    for field in ('page','image'):
                        url=original.get(field)
                        if isinstance(url,str) and url.startswith('https://'):
                            prior.setdefault(str(pid),set()).add(url)
            for k,v in value.items():
                if isinstance(v,(dict,list)): remember(v,k)
        elif isinstance(value,list):
            for v in value: remember(v)
    remember(ledger_doc)
    for cfg in policy.values():
        if isinstance(cfg,dict): remember(cfg.get('visualReviewEvidence',[]))
    def exact_key(p):
        brand=p.get('brand')
        name=p.get('name')
        category=p.get('category')
        if not brand or not name or not category or not namekey(name,p):
            return None
        return (norm(brand),namekey(name,p),category)
    refs={}
    if isinstance(expansion,dict) and expansion.get('market')=='KR' and expansion.get('provenance')=='official_listing_identity_only':
        for p in expansion.get('products',[]):
            if not str(p.get('id','')).startswith('lookup:') or p.get('sourceMarket','KR')!='KR': continue
            key=exact_key(p); url=p.get('officialUrl')
            try:
                if key and url and allowed(url,{host(url)}) and explicit_sku(url):
                    refs.setdefault(key,set()).add(url)
            except (ValueError,TypeError): pass
    work=[]; counts=Counter(); recovery_ids=set(recovery_ids or ())
    for p in rows:
        pid=str(p['id'])
        recovery=pid in recovery_ids
        if not recovery and (p.get('image') or photos.get(pid) or pid in cached_ids or collection_source(p,policy)): continue
        known=set(prior.get(pid,set()))
        if recovery and collection_source(p,policy): known.add(collection_source(p,policy))
        cfg=policy.get(p.get('brand')) or {}
        offer=photo_offer_product(p)
        hints=[]
        if offer is not None:
            hints=sorted(refs.get(exact_key(offer),set())-known)
        if offer is None: action='clarify_product_offer_before_photo'
        elif recovery or cfg.get('collectionAccessDenied') or known: action='find_independent_alternative_source'
        elif hints: action='review_exact_catalog_reference'
        elif not p.get('brand'): action='identify_brand_and_product'
        else: action='find_exact_product_source'
        counts[action]+=1
        work.append({'id':pid,'brand':p.get('brand'),'name':p.get('name'),'volume':p.get('volume'),
                     'category':p.get('category'),'listingUrl':p.get('listingUrl'),'officialUrl':p.get('officialUrl'),
                     'referenceCandidates':hints,'previousReferenceUrls':sorted(known),'action':action,
                     'query':' '.join(dict.fromkeys(str(v) for v in (p.get('brand'),VOL.sub('',p.get('name') or '').strip()) if v)),
                     'collectionAuthorized':False,'publicationAllowed':False,'recoveryResearch':recovery})
    # Four core categories remain equal; alternate references remain in the
    # queue, but fresh exact hints and previously unreviewed products come first.
    work.sort(key=lambda p:(product_priority(p),p['action']=='clarify_product_offer_before_photo',
                           bool(p['previousReferenceUrls']),not bool(p['referenceCandidates']),
                           not bool(p['brand']),p['brand'] or '',p['id']))
    # Reserve a bounded share for alternate routes without starving unregistered products.
    # Core categories remain ahead of sunscreen even across both research lanes.
    chosen=[]
    for category_priority in (0,1):
        group=[p for p in work if product_priority(p)==category_priority]
        fresh=[p for p in group if not p['recoveryResearch']]
        recover=[p for p in group if p['recoveryResearch']]
        while (fresh or recover) and len(chosen)<max(0,limit):
            if recover: chosen.append(recover.pop(0))
            if fresh and len(chosen)<max(0,limit): chosen.append(fresh.pop(0))
    return {'total':len(work),'actionCounts':dict(counts),'recoveryResearchCount':sum(p['recoveryResearch'] for p in work),'rows':chosen}

def allowed_image(url,cfg):
    hosts=set(cfg.get('page_hosts',[]))|set(cfg.get('image_hosts',[]))
    scoped=cfg.get('image_path_prefixes',{})
    h=host(url)
    if not allowed(url,hosts|set(scoped)): return False
    if h in scoped:
        path=urlsplit(url).path
        if re.search(r'(?i)%2e|%2f|%5c|\\\\',path) or any(part in ('.','..') for part in path.split('/')): return False
        return any(path.startswith(prefix) for prefix in scoped[h])
    return True

def secure_official_image_url(image, html, page, cfg):
    # Some official pages expose an HTTP JSON-LD URL alongside an explicit
    # HTTPS representative image. Select only a live, same-file HTTPS link;
    # never rewrite the scheme of an unverified URL or follow a blocked redirect.
    old=urlsplit(image)
    if old.scheme!='http' or old.username or old.password or old.port not in (None,80):
        return image
    if host(image)!=host(page) or host(page) not in cfg.get('page_hosts',[]):
        return image
    parser=Parser(); parser.feed(html)
    secure=parser.meta.get('og:image:secure_url','')
    options=[secure,parser.meta.get('og:image','')]+sorted(parser.images)
    for raw in options:
        if not raw: continue
        new=urljoin(page,raw); dest=urlsplit(new)
        if host(new)!=host(image) or dest.path!=old.path or dest.query!=old.query:
            continue
        if allowed_image(new,cfg) and not BAD.search(new):
            return new
    return image

def collect(p,policy,fetch,seen_urls,seen_hashes):
    comparison=photo_offer_product(p)
    if comparison is None: raise Hold('bundle_or_variant')
    cfg=policy.get(p['brand']) or {}
    url=collection_source(p,policy)
    if not url: raise Hold('official_source_needed_or_access_denied')
    retailer=None
    if str(p['id']) in (policy.get('__reviewed_search_override__') or []) or cfg.get('collectionAccessDenied') or not allowed(url,set(cfg.get('page_hosts',[]))):
        retailer=independent_retailer_config(p,policy)
        if not retailer or url!=retailer['page']: raise Hold('retailer_source_not_approved')
        cfg=retailer
    if comparison is not p and not retailer and not (exact_registered_sku(p,url) or url in (p.get('officialUrl'),p.get('listingUrl'))):
        raise Hold('offer_source_identity_unverified')
    hosts=set(cfg.get('page_hosts',[])); cdns=set(cfg.get('image_hosts',[]))|hosts|set(cfg.get('image_path_prefixes',{}))
    html,ctype,final=fetch.get(url,hosts,MAX_HTML)
    if page_key(final)!=page_key(url) or ctype not in ('text/html','application/xhtml+xml'): raise Hold('page_redirect_or_type')
    if retailer and encoded_url(final)!=encoded_url(url): raise Hold('retailer_sku_mismatch')
    strict_title=reviewed_title_source_product(p,cfg,url) if not retailer else None
    img,title,method=retailer_candidate(comparison,html.decode('utf-8','replace'),final,cfg) if retailer else candidate(strict_title or comparison,html.decode('utf-8','replace'),final,allow_missing_volume=comparison is p and strict_title is None)
    gallery=biodance_gallery(p) if not retailer else None
    if gallery and page_key(final)==('biodance.co.kr',gallery[0]):
        # Only use the exact visually reviewed alternative when it is still
        # present as an image on the live official SKU page.
        parser=Parser(); parser.feed(html.decode('utf-8','replace'))
        if encoded_url(gallery[4]) not in {encoded_url(urljoin(final,u)) for u in parser.images}:
            raise Hold('reviewed_gallery_image_missing')
        img=gallery[4]
        method='official_gallery_volume_pending' if method.endswith('volume_pending') else 'official_gallery_review'
    if retailer and encoded_url(img) not in {encoded_url(u) for u in cfg['image_urls']}: raise Hold('retailer_image_url_not_approved')
    if not retailer and not allowed_image(img,cfg):
        img=secure_official_image_url(img,html.decode('utf-8','replace'),final,cfg)
    if BAD.search(img): raise Hold('image_host_or_placeholder',{'placeholderHint':True})
    if not allowed_image(img,cfg):
        parsed=urlsplit(img)
        raise Hold('image_host_or_placeholder',{'observedImageHost':host(img),'observedImagePath':parsed.path,'observedImageScheme':parsed.scheme,'observedImagePort':parsed.port,'observedImageHasCredentials':bool(parsed.username or parsed.password),'sourcePageKey':list(page_key(final))})
    if img in seen_urls: raise Hold('duplicate_image_review')
    data,ctype,img_final=fetch.get(img,cdns,MAX_IMG)
    if BAD.search(img_final): raise Hold('placeholder_redirect')
    if retailer and encoded_url(img_final)!=encoded_url(img): raise Hold('retailer_image_redirect')
    digest=inspect_image(data,ctype,allow_mime_mismatch=True)
    with Image.open(io.BytesIO(data)) as im:
        actual_format=im.format
        # A light border is only a review hint, not proof of a single product.
        sample=im.convert('RGBA'); sample.thumbnail((80,80))
        sample=Image.alpha_composite(Image.new('RGBA',sample.size,'white'),sample).convert('RGB')
        w,h=sample.size
        border=[sample.getpixel((x,y)) for x,y in ((0,0),(w-1,0),(0,h-1),(w-1,h-1),(w//2,0),(w//2,h-1))]
        light_border=sum(min(px)>=235 and max(px)-min(px)<=15 for px in border)>=5
    if img in seen_urls or img_final in seen_urls or digest in seen_hashes: raise Hold('duplicate_image_review')
    return {'id':p['id'],'name':p['name'],'volume':p.get('volume'),'brand':p['brand'],'page':final,'image':img_final,'observedName':title,'method':method,'saleOfferReviewRequired':comparison is not p,'sourceType':retailer['sourceType'] if retailer else 'official','sourceEvidence':{'access':retailer['accessEvidence'],'identity':retailer['identityEvidence'],'gtin':retailer.get('gtin'),'checkedAt':retailer['checkedAt']} if retailer else None,'sha256':digest,'status':'review_required','rightsConfirmed':False,'volumeEvidencePending':method.endswith('volume_pending'),'declaredContentType':ctype,'decodedFormat':actual_format,'mimeMismatch':actual_format!={'image/jpeg':'JPEG','image/png':'PNG','image/webp':'WEBP'}[ctype],'lightBorderHint':light_border,'visualProductVerified':False,'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}

def failure(attempts, error, now=None):
    if isinstance(error, Retry) and attempts<5:
        return {"status":"retry","reason":str(error),"nextRetry":(time.time() if now is None else now)+max(error.retry_after,min(86400,900*2**min(attempts,6)))}
    return {"status":"hold","reason":str(error),**({'diagnostic':error.evidence} if isinstance(error,Hold) and error.evidence else {})}

def checkpoint_identity(p):
    return {**{k:p.get(k) for k in ('brand','name','volume','listingUrl','officialUrl')},'id':str(p['id'])}

MATCHER_REVISION=17  # Capacity-independent representative photo matching; never auto-approve.
REVISIT_REASONS={'name_mismatch','product_identity_or_image_ambiguous','invalid_record_or_metadata:UnicodeEncodeError','volume_missing_or_mismatch','image_host_or_placeholder','canonical_mismatch'}

def can_revisit(v,policy=None):
    # Retry a fixed missing-volume serialization bug once, not unrelated malformed records.
    missing_volume_bug=(v.get('reason')=='invalid_record_or_metadata:KeyError' and v.get('matcherRevision')==3 and v.get('identity',{}).get('volume') is None)
    old_matcher=(v.get('reason') in REVISIT_REASONS or (v.get('reason')=='image_mime_mismatch' and v.get('matcherRevision',1)>=2)) and v.get('matcherRevision',1)<3
    diagnostic_retry=v.get('reason') in ('canonical_mismatch','image_host_or_placeholder') and v.get('matcherRevision',1)<5 and not v.get('diagnostic')
    d=v.get('diagnostic',{}); cfg=(policy or {}).get(v.get('identity',{}).get('brand'),{})
    scoped_retry=(v.get('reason')=='image_host_or_placeholder' and v.get('matcherRevision',1)<9 and d.get('observedImageHost') and d.get('observedImagePath') and not cfg.get('collectionAccessDenied') and allowed_image('https://'+d['observedImageHost']+d['observedImagePath'],cfg))
    identity=v.get('identity',{})
    title_retry=(v.get('reason') in ('volume_missing_or_mismatch','product_identity_or_image_ambiguous') and v.get('matcherRevision',1)<7
        and bool(catalog_title_volume(identity)) and bool(explicit_sku(identity.get('officialUrl') or identity.get('listingUrl') or ''))
        and not cfg.get('collectionAccessDenied'))
    lindsay_retry=(v.get('reason')=='canonical_mismatch' and v.get('matcherRevision',1)<7 and identity.get('brand')=='린제이'
        and not cfg.get('collectionAccessDenied') and d.get('canonicalHost') in ('lindsay.co.kr','www.lindsay.co.kr')
        and isinstance(d.get('requestedPageKey'),list) and len(d['requestedPageKey'])==2
        and d['requestedPageKey'][0]=='lindsayshop.com' and bool(d.get('canonicalSku'))
        and d['canonicalSku']==d['requestedPageKey'][1])
    merry_retry=(v.get('reason')=='name_mismatch' and v.get('matcherRevision',1)<10
        and merryplanet_sku50(identity) and not cfg.get('collectionAccessDenied'))
    biodance_retry=(v.get('reason')=='name_mismatch' and v.get('matcherRevision',1)<11
        and biodance_gallery(identity) and not cfg.get('collectionAccessDenied'))
    # Only retry affected identity failures for registered exact official
    # storefront URLs; denied sources, known sizes and access failures stay held.
    source=collection_source(identity,policy or {}) if identity.get('id') and identity.get('brand') else None
    missing_catalog_retry=(v.get('reason') in ('volume_missing_or_mismatch','product_identity_or_image_ambiguous')
        and v.get('matcherRevision',1)<12 and not expected_volume(identity,True)
        and not volumes(identity.get('name','')) and not cfg.get('collectionAccessDenied')
        and bool(source) and allowed(source,set(cfg.get('page_hosts',[])))
        and exact_registered_sku(identity,source))
    offer_retry=(v.get('reason')=='bundle_or_variant' and v.get('matcherRevision',1)<13
        and not explicit_non_single_offer(identity.get('name')) and not cfg.get('collectionAccessDenied')
        and bool(source) and allowed(source,set(cfg.get('page_hosts',[])))
        and exact_registered_sku(identity,source))
    catalog_offer_retry=(v.get('reason')=='bundle_or_variant' and v.get('matcherRevision',1)<14
        and explicit_non_single_offer(identity.get('name')) and photo_offer_product(identity) is not None
        and not cfg.get('collectionAccessDenied') and bool(source)
        and allowed(source,set(cfg.get('page_hosts',[])))
        and (exact_registered_sku(identity,source) or source in (identity.get('officialUrl'),identity.get('listingUrl'))))
    # Revisit the unresolved Matrixyl image once to distinguish scheme errors
    # from real access restrictions. The other two Derma Factory IDs already
    # have direct review evidence, so do not repeat their binary collection.
    secure_metadata_retry=(v.get('reason')=='image_host_or_placeholder' and v.get('matcherRevision',1)<15
        and identity.get('id')=='listed:22640810b282f82d13a54082' and identity.get('brand')=='더마팩토리'
        and d.get('observedImageHost')=='dermafactory.net' and d.get('observedImagePath')=='/cdn/shop/files/1000x1000__15.jpg'
        and not cfg.get('collectionAccessDenied') and not v.get('reuseProhibited') and not v.get('takedownRequested')
        and source=='https://dermafactory.net/ko/products/matrixyl-multi-wrinkle-serum-30ml')
    # Keep canonical identity checks intact; only retry the separately reviewed
    # exact base product page after a recorded variant-selector mismatch.
    corrected=(cfg.get('reviewed_title_sources') or {}).get(identity.get('id'),{})
    correction=corrected.get('canonicalSourceCorrection') or {}
    previous_source=correction.get('previousPage')
    canonical_source_retry=(v.get('status')=='hold' and v.get('reason')=='canonical_mismatch'
        and v.get('matcherRevision',1)<16 and identity.get('brand')=='더마팩토리'
        and identity.get('id') in ('listed:76bbcf9e17bcc4576edeab27','listed:af3f2a9972936f7d5e5a347b')
        and not cfg.get('collectionAccessDenied') and not v.get('reuseProhibited') and not v.get('takedownRequested')
        and bool(source and previous_source) and v.get('attemptedSource')==previous_source
        and allowed(previous_source,{'dermafactory.net'}) and allowed(source,{'dermafactory.net'})
        and urlsplit(previous_source).path==urlsplit(source).path
        and bool(re.fullmatch(r'variant=\d+',urlsplit(previous_source).query))
        and not urlsplit(source).query and not urlsplit(source).fragment
        and d.get('requestedPageKey')==list(page_key(previous_source))
        and d.get('canonicalHost')=='dermafactory.net'
        and d.get('canonicalPath')==urlsplit(source).path and d.get('canonicalSku') is None
        and reviewed_title_source_product(identity,cfg,source) is not None)
    volume_policy_retry=(v.get('reason')=='volume_missing_or_mismatch' and v.get('matcherRevision',1)<17
        and not cfg.get('collectionAccessDenied') and not v.get('reuseProhibited') and not v.get('takedownRequested'))
    # Older JSON-LD matching collapsed capacity failures into this generic reason.
    # Only retry a currently registered source, once per matcher revision.
    legacy_ambiguous_retry=(v.get('reason')=='product_identity_or_image_ambiguous' and v.get('matcherRevision',1)<17
        and bool(source) and not cfg.get('collectionAccessDenied') and not v.get('reuseProhibited') and not v.get('takedownRequested'))
    return bool(volume_policy_retry or legacy_ambiguous_retry or missing_volume_bug or old_matcher or diagnostic_retry or scoped_retry or title_retry or lindsay_retry or merry_retry or biodance_retry or missing_catalog_retry or offer_retry or catalog_offer_retry or secure_metadata_retry or canonical_source_retry) and v.get('attempts',0)<5

def collection_attempt_scope(p, previous, policy):
    """Reset a spent budget only for a confirmed correction or a separately
    registered new source. Preserve prior attempts; do not retry blocked origins."""
    url=collection_source(p,policy)
    attempts=previous.get('attempts',0)
    if not url or previous.get('status')=='review_required' or previous.get('takedownRequested'):
        return attempts,False,url
    if previous.get('identity') not in (None,checkpoint_identity(p)):
        return attempts,False,url
    old=previous.get('attemptedSource')
    history=previous.get('attemptHistory',[])
    # A previously attempted URL cannot receive a fresh budget by switching back.
    prior_urls={v.get('source') for v in history if isinstance(v,dict)}
    known_old={u for u in (old,) if u}
    if not old:
        ident=previous.get('identity') or {}
        known_old={u for u in (ident.get('officialUrl'),ident.get('listingUrl')) if u}
    access_failure=previous.get('reason') in ('robots_disallowed','http_403','http_401','redirect_not_allowed','redirect_requires_explicit_review')
    cfg=policy.get(p.get('brand')) or {}
    alt=independent_retailer_config(p,policy)
    if attempts and known_old and url not in known_old and url not in prior_urls and alt and url==alt.get('page'):
        # Do not use a new page on a blocked origin, even if it has a different SKU.
        def root_host(u): return host(u).lower().removeprefix('www.')
        try:
            h=root_host(url)
            distinct=all(h!=root_host(u) and not h.endswith('.'+root_host(u)) and not root_host(u).endswith('.'+h) for u in known_old)
        except (ValueError,TypeError,AttributeError): distinct=False
        if distinct and not previous.get('reuseProhibited'):
            return 0,True,url
    # A concrete matcher correction may reopen the capped budget once.
    # can_revisit already scopes corrections by reason and old revision.
    if (attempts>=5 and not access_failure and not cfg.get('collectionAccessDenied')
            and not previous.get('reuseProhibited') and previous.get('matcherRevision',1)<MATCHER_REVISION
            and can_revisit({**previous,'attempts':0},policy)):
        return 0,True,url
    return attempts,False,url

def collection_skip_reason(p, previous, policy, has_existing=False, needs_repair=False, now=None):
    """One exclusive reason per effective product, without granting access or approval."""
    if previous.get('takedownRequested') or previous.get('reuseProhibited'):
        return 'explicit_restriction'
    if previous.get('status') == 'review_required':
        return 'pending_candidate_review'
    if has_existing and not needs_repair:
        return 'existing_photo_preserved'
    attempts, reopened, source = collection_attempt_scope(p, previous, policy)
    if not source:
        return 'source_not_registered'
    if attempts >= 5:
        return 'retry_budget_exhausted'
    if previous.get('status') == 'hold' and not previous.get('auditOnly') and not reopened and not can_revisit(previous, policy):
        return 'terminal_hold:' + str(previous.get('reason') or 'unknown')
    if previous.get('nextRetry', 0) > (time.time() if now is None else now):
        return 'retry_backoff'
    return None

def hold_recovery_plan(state):
    # Offline review queue: never an access bypass or automatic approval.
    groups={}
    for key,v in state.items():
        if v.get('status')!='hold' or v.get('auditOnly'): continue
        reason=v.get('reason','unknown')
        if reason in ('robots_disallowed','http_403','http_401','redirect_not_allowed','redirect_requires_explicit_review'):
            action='find_independently_permitted_exact_sku_source'
        elif reason in ('name_mismatch','product_identity_or_image_ambiguous','volume_missing_or_mismatch','canonical_mismatch'):
            action='compare_exact_product_title_and_official_alias_evidence'
        elif reason in ('image_host_or_placeholder','placeholder_redirect','no_representative_image'):
            action='verify_official_image_path_or_alternate_single_product_image'
        elif reason in ('image_size_or_format','image_decode_failed','invalid_content_type','image_mime_mismatch'):
            action='find_valid_same_sku_representative_image'
        elif reason=='bundle_or_variant':
            action='exclude_bundle_or_verify_separate_exact_single_sku'
        else:
            action='review_record_without_relaxing_validation'
        groups.setdefault(action,[]).append({'id':key,'reason':reason,'attempts':v.get('attempts',0),'identity':v.get('identity',{}),'diagnostic':v.get('diagnostic',{}),'publicationAllowed':False})
    return [{'action':k,'count':len(v),'rows':v} for k,v in sorted(groups.items())]

def product_priority(p):
    # All four core product groups are equal. Only sunscreen is deferred.
    category=norm(p.get('category',''))
    return 1 if category in ('sunscreen','suncream','sunblock','suncare','sun','선크림','자외선차단제') else 0

def prioritized_queue(fresh,retries,needs_repair):
    # Preserve the existing fresh/retry and ID ordering within each priority.
    # Existing image repair must not be postponed merely because it is sunscreen.
    return sorted(fresh+retries,key=lambda p: 0 if needs_repair(p) else product_priority(p))

def run_locked(args):
    repo=Path(args.repo).resolve(); out=Path(args.out).resolve()
    if out==repo or repo in out.parents: raise SystemExit('staging must be outside repo')
    if not args.seed and not args.effective: raise SystemExit('full collection requires effective search index')
    photos=read(repo/'src/data/officialProductPhotos.json'); rows=read(repo/'src/data/retailRoutineLookup.json'); policy=read(Path(args.policy))
    if args.effective: rows=read(Path(args.effective))
    if len({str(x['id']) for x in rows})!=len(rows): raise SystemExit('duplicate input IDs')
    state=read(out/'state.json',{}); seen_urls=set(photos.values())|{x['image'] for x in rows if x.get('image')}; seen_hashes=set()
    ledger_doc=read(Path(args.ledger),{}) if args.ledger else {}
    ledger=ledger_doc.get('records',{})
    cached_ids=set()
    for p in rows:
        key=str(p['id']); cached=ledger.get(key,{})
        if (cached.get('id')==key and all(cached.get(k)==p.get(k) for k in ('name','volume','listingUrl'))
            and cached.get('binaryHashVerified') is True and cached.get('image')
            and re.fullmatch(r'[a-f0-9]{64}',cached.get('sha256',''))):
            cached_ids.add(key); seen_urls.add(cached['image']); seen_hashes.add(cached['sha256'])
    # No manual per-brand approval flag: known official hosts can enter the queue.
    # Fetcher still enforces robots, redirects, HTTPS, throttling and host limits.
    from audit_existing_photos import audit, repair_needed
    bundled=read(repo/'src/data/bundledProductPhotos.json',{})
    audited=audit(rows,photos,bundled,policy,repo,state,limit=20) if not args.seed else 0
    atomic(out/'state.json',state)
    def needs_repair(p): return repair_needed(p,photos,bundled,state.get(str(p['id']),{}))
    policy,reused_source_ids=reuse_reviewed_catalog_sources(rows,policy,read(repo/'src/data/listedFormulaSources.json',{}))
    search_research=read(repo/'docs/dearsince-google-image-research-20261222.json',{})
    policy,reused_search_ids=reuse_reviewed_search_sources(rows,policy,search_research)

    gaps=source_gap_report(rows,photos,policy,cached_ids)
    discovery_plan=source_discovery_plan(rows,photos,policy,cached_ids,read(repo/'src/data/routineLookupExpansion.json',{}),read(repo/'data/official-brand-candidates.json',[]))
    effective_rows=rows
    if not args.seed: rows=[p for p in rows if collection_source(p,policy)]
    # Resume only matching product identities; never reuse stale SKU evidence.
    current={str(p['id']):p for p in rows}
    for k,v in list(state.items()):
        p=current.get(k)
        if p is not None and v.get('identity')!=checkpoint_identity(p):
            del state[k]
            continue
        if p is not None and v.get('status')=='review_required': seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
    rank={id:i for i,id in enumerate(PR465)}
    rows.sort(key=lambda p:(bool(state.get(str(p['id']),{}).get('attempts',0)),rank.get(p['id'],len(rank)),str(p['id'])))
    if args.seed: rows=[p for p in rows if p['id'] in rank]
    def normal_skip_reason(p):
        key=str(p['id'])
        previous=state.get(key,{})
        has_existing=bool(key in cached_ids or photos.get(key) or p.get('image'))
        return collection_skip_reason(p,previous,policy,has_existing,needs_repair(p))
    def eligible(p):
        return normal_skip_reason(p) is None
    approvals=read(repo/'scripts/product-photo-audit/approved-thumbnail-evidence.json',{})
    alternate_policy,alternate_ids=reviewed_search_alternative_policy(effective_rows,policy,search_research,state,approvals) if not args.seed else (policy,[])
    alternate_rows=[p for p in effective_rows if str(p['id']) in alternate_ids and (needs_repair(p) or not (str(p['id']) in cached_ids or photos.get(str(p['id'])) or p.get('image')))]
    alternate_ids={str(p['id']) for p in alternate_rows}
    # Account for every effective ID once; alternative eligibility is not publication.
    selected_ids={str(p['id']) for p in rows}
    queue_reasons=Counter()
    for p in effective_rows:
        key=str(p['id'])
        if key in alternate_ids:
            reason='eligible_alternative'
        elif args.seed and key not in selected_ids:
            reason='outside_seed'
        else:
            reason=normal_skip_reason(p) or 'eligible_normal'
        queue_reasons[reason]+=1
    if sum(queue_reasons.values())!=len(effective_rows):
        raise ValueError('collection queue denominator mismatch')
    queue=[p for p in rows if str(p['id']) not in alternate_ids and eligible(p)]
    fresh=[p for p in queue if not state.get(str(p['id']),{}).get('attempts',0)]
    retries=[p for p in queue if state.get(str(p['id']),{}).get('attempts',0)]
    fetch=Fetcher(); count=0; outcomes=Counter(); source_outcomes=Counter(); first_attempts=0; reattempts=0
    alternative_count=0
    # All alternate attempts share the ordinary per-run limit and Fetcher.
    # Include known restricted hashes even if they have never been selected.
    blocked_hashes={str(r['sha256']) for r in search_research.get('records',[]) if isinstance(r,dict) and r.get('sha256') and (str(r.get('status','')).startswith('restricted') or r.get('status')=='explicit_source_restriction' or any(r.get(f) is True for f in ('reuseProhibited','collectionAccessDenied','takedownRequested')))} if isinstance(search_research,dict) else set()
    for p in prioritized_queue(alternate_rows,[],needs_repair):
        if count>=args.limit: break
        k=str(p['id']); prev=state[k]; page=collection_source(p,alternate_policy)
        attempts=prev.get('alternativeAttempts',{}).get(alternative_attempt_key(page),{}).get('attempts',0)+1
        count+=1; alternative_count+=1; reattempts+=1
        try:
            v=collect(p,alternate_policy,fetch,seen_urls,seen_hashes|blocked_hashes)
            seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
        except (Retry,Hold) as e: v=failure(attempts,e)
        except (ValueError,TypeError,KeyError) as e: v={'status':'hold','reason':'invalid_record_or_metadata:'+type(e).__name__}
        v.update(attempts=attempts,identity=checkpoint_identity(p),matcherRevision=MATCHER_REVISION,attemptedSource=page)
        outcomes[v['status']]+=1
        if v['status']=='review_required': source_outcomes[v.get('sourceType','official')]+=1
        state[k]=record_alternative_attempt(prev,v,page); atomic(out/'state.json',state)
    for p in prioritized_queue(fresh,retries,needs_repair):
        k=str(p['id']); prev=state.get(k,{})
        if not eligible(p): continue
        budget,reopened,source=collection_attempt_scope(p,prev,policy)
        if count>=args.limit: break
        count+=1; attempts=budget+1
        if not prev.get('attempts',0): first_attempts+=1
        else: reattempts+=1
        try:
            v=collect(p,policy,fetch,seen_urls,seen_hashes); seen_urls.add(v['image']); seen_hashes.add(v['sha256'])
        except (Retry, Hold) as e: v=failure(attempts,e)
        except (ValueError, TypeError, KeyError) as e: v={'status':'hold','reason':'invalid_record_or_metadata:'+type(e).__name__}
        v['attempts']=attempts; v['identity']=checkpoint_identity(p); v['matcherRevision']=MATCHER_REVISION
        if source: v['attemptedSource']=source
        history=list(prev.get('attemptHistory',[]))
        if reopened:
            history.append({'source':prev.get('attemptedSource'),'reason':prev.get('reason'),'attempts':prev.get('attempts',0),'matcherRevision':prev.get('matcherRevision',1)})
        if history: v['attemptHistory']=history
        v['totalAttempts']=prev.get('totalAttempts',prev.get('attempts',0))+1
        outcomes[v['status']]+=1
        if v['status']=='review_required': source_outcomes[v.get('sourceType','official')]+=1
        if prev.get('photoHealth'): v['photoHealth']=prev['photoHealth']
        if prev.get('photoVisualDefect'): v['photoVisualDefect']=prev['photoVisualDefect']
        state[k]=v; atomic(out/'state.json',state)
    atomic(out/'state.json',state)
    # Re-run publication eligibility over the complete effective catalog after every collection.
    # Only emit diagnostics; never write the proposed photo map or grant approvals.
    from stage_thumbnail_batch import stage
    approvals=read(repo/'scripts/product-photo-audit/approved-thumbnail-evidence.json',{})
    _,_,publication=stage(effective_rows,photos,{},state,{'records':ledger},approvals,policy,bundled,research=search_research)
    recovery_ids={r['id'] for r in publication['reviewQueue'] if r['lane'] in ('permitted_source_alternative','alternate_photo')}
    # For terminal holds, research another exact source rather than reopening a denied route.
    for p in effective_rows:
        key=str(p['id']); previous=state.get(key,{})
        if (previous.get('status')=='hold' and not previous.get('auditOnly') and
            previous.get('identity')==checkpoint_identity(p) and
            not previous.get('takedownRequested') and not previous.get('reuseProhibited') and
            (needs_repair(p) or not (p.get('image') or photos.get(key) or key in cached_ids))):
            recovery_ids.add(key)
    research_queue=source_research_queue(effective_rows,photos,policy,cached_ids,
        read(repo/'src/data/routineLookupExpansion.json',{}),[ledger_doc,search_research,state],
        limit=args.limit,recovery_ids=recovery_ids)
    publication_summary={'readyCount':publication['readyCount'],'candidateCount':publication['candidateCount'],'unreviewedCandidates':publication['unreviewedCandidates'],'reviewQueueCount':len(publication['reviewQueue']),'taskCounts':dict(Counter(task for row in publication['reviewQueue'] for task in row['tasks'])),'triage':publication['reviewTriage'],'sourceRightsCounts':publication['sourceRightsCounts'],'publicationPerformed':False}
    atomic(out/'report.json',{'publicationReview':publication_summary,'publicationReviewQueue':publication['reviewQueue'],'attempted':count,'firstAttempts':first_attempts,'reattempts':reattempts,'newOutcomes':dict(outcomes),'newCandidateSourceTypes':dict(source_outcomes),'cachedVerifiedIds':len(cached_ids),'collectionEligibleRows':len(rows),'sourceGapBrands':len(gaps),'sourceGapPriority':gaps,'holdRecoveryPlan':hold_recovery_plan(state),'sourceDiscoveryPlan':discovery_plan,'sourceResearchQueue':research_queue,'sourceDiscoveryPlanRows':sum(g['count'] for g in discovery_plan),'reusedReviewedCatalogSourceIds':reused_source_ids,'reusedReviewedCatalogSourceCount':len(reused_source_ids),'reusedReviewedSearchSourceIds':reused_search_ids,'reusedReviewedSearchSourceCount':len(reused_search_ids),'reviewedAlternativeReadyBeforeRun':len(alternate_rows),'reviewedAlternativeAttempts':alternative_count,'collectionQueueDenominator':len(effective_rows),'collectionQueueReasonCounts':dict(queue_reasons),'freshReadyBeforeRun':len(fresh),'retryReadyBeforeRun':len(retries),'excludedNonSingleListingRows':sum(not p.get('image') and not photos.get(str(p['id'])) and photo_offer_product(p) is None for p in (read(Path(args.effective)) if args.effective else [])),'catalogOfferReviewRows':sum(not p.get('image') and not photos.get(str(p['id'])) and explicit_non_single_offer(p.get('name')) and photo_offer_product(p) is not None for p in (read(Path(args.effective)) if args.effective else [])),'missingWithoutRegisteredSource':sum(not p.get('image') and not photos.get(str(p['id'])) and not collection_source(p,policy) for p in (read(Path(args.effective)) if args.effective else [])),'existingPhotoAuditCheckedThisRun':audited,'existingPhotoHealth':dict(Counter(v['photoHealth']['status'] for v in state.values() if v.get('photoHealth'))),'statuses':dict(Counter(v['status'] for v in state.values() if not v.get('auditOnly'))),'candidates':[v for v in state.values() if v['status']=='review_required']})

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
