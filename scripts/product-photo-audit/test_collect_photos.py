import io,json,unittest
from PIL import Image
from collect_photos import *
P={'id':'listed:1','brand':'라타플랑','name':'라타플랑 미나리 진정 세럼','volume':'50ml'}
U='https://rataplan.co.kr/product/detail.html?product_no=113'
I='https://rataplan.co.kr/product.jpg'
def html(name='미나리 진정 세럼 50ml',image=I, url=U):
    return '<script type="application/ld+json">'+json.dumps({'@type':'Product','name':name,'image':image,'url':url},ensure_ascii=False)+'</script>'
class Tests(unittest.TestCase):
    def test_name_volume(self): match(P,'라타플랑 미나리 진정 세럼 50 ml')
    def test_other_volume(self):
        with self.assertRaises(Hold): match(P,'미나리 진정 세럼 100ml')
    def test_missing_volume(self):
        with self.assertRaises(Hold): match(P,'미나리 진정 세럼')
    def test_other_name(self):
        with self.assertRaises(Hold): match(P,'미나리 진정 토너 50ml')
    def test_bundle(self):
        with self.assertRaises(Hold): match(P,'미나리 진정 세럼 50ml x 2')
    def test_product(self): self.assertEqual(candidate(P,html(),U),(I,'미나리 진정 세럼 50ml','jsonld_product'))
    def test_other_sku(self):
        with self.assertRaises(Hold): candidate(P,html(url=U.replace('113','114')),U)
    def test_og_manual(self): self.assertEqual(candidate(P,'<meta property="og:title" content="미나리 진정 세럼 50ml"><meta property="og:image" content="'+I+'">',U)[2],'og_manual_review')
    def test_allowed(self):
        self.assertFalse(allowed('https://rataplan.co.kr.evil.test/a',{'rataplan.co.kr'})); self.assertFalse(allowed('http://rataplan.co.kr/a',{'rataplan.co.kr'}))
    def test_decode(self):
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG'); self.assertEqual(len(inspect_image(b.getvalue(),'image/png')),64)
    def test_fake_image(self):
        with self.assertRaises(Hold): inspect_image(b'<html>oops</html>','image/png')
    def test_duplicate(self):
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
        class Mock:
            def get(self,url,hosts,limit): return (html().encode(),'text/html',url) if url==U else (b.getvalue(),'image/png',url)
        p={**P,'listingUrl':U}; policy={'라타플랑':{'page_hosts':['rataplan.co.kr']}}
        with self.assertRaisesRegex(Hold,'duplicate'): collect(p,policy,Mock(),{I},set())
        with self.assertRaisesRegex(Hold,'duplicate'): collect(p,policy,Mock(),set(),{hashlib.sha256(b.getvalue()).hexdigest()})
    def test_retry_backoff(self):
        self.assertEqual(failure(1,Retry('http_429'),100)['nextRetry'],1900)
        self.assertEqual(failure(5,Retry('http_503'),100)['status'],'hold')
    def test_checkpoint(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'state.json'; atomic(p,{'listed:1':{'status':'retry'}})
            self.assertEqual(read(p)['listed:1']['status'],'retry')
            self.assertFalse(p.with_suffix('.json.tmp').exists())
    def test_no_autoapproval(self):
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
        class Mock:
            def get(self,url,hosts,limit): return (html().encode(),'text/html',url) if url==U else (b.getvalue(),'image/png',url)
        p={**P,'listingUrl':U}; policy={'라타플랑':{'page_hosts':['rataplan.co.kr']}}
        v=collect(p,policy,Mock(),set(),set()); self.assertEqual(v['status'],'review_required'); self.assertFalse(v['rightsConfirmed'])
    def test_collection_source_without_manual_approval(self):
        p={**P,'listingUrl':U}; policy={'라타플랑':{'page_hosts':['rataplan.co.kr']}}
        self.assertEqual(collection_source(p,policy),U)
        policy['라타플랑']['collectionAccessDenied']=True
        self.assertIsNone(collection_source(p,policy))
        self.assertIsNone(collection_source(p,{}))
        self.assertIsNone(collection_source({**p,'listingUrl':'https://untrusted.example/product'}, {'라타플랑':{'page_hosts':['rataplan.co.kr']}}))
    def test_retry_after_seconds(self):
        self.assertEqual(retry_delay('3600',100),3600)
        self.assertEqual(failure(1,Retry('http_429',3600),100)['nextRetry'],3700)
    def test_retry_after_date(self):
        self.assertEqual(retry_delay('Thu, 01 Jan 1970 01:00:00 GMT',100),3500)
    def test_redirect_stops_even_for_approved_host(self):
        from urllib.request import Request
        with self.assertRaisesRegex(Hold,'redirect_requires_explicit_review'):
            Redirect({'rataplan.co.kr'}).redirect_request(Request(U),None,302,'',{},U+'#new')
if __name__=='__main__': unittest.main()

