import io,json,unittest
from PIL import Image
from collect_photos import *
P={'id':'listed:1','brand':'라타플랑','name':'라타플랑 미나리 진정 세럼','volume':'50ml'}
U='https://rataplan.co.kr/product/detail.html?product_no=113'
I='https://rataplan.co.kr/product.jpg'
def html(name='미나리 진정 세럼 50ml',image=I, url=U):
    return '<script type="application/ld+json">'+json.dumps({'@type':'Product','name':name,'image':image,'url':url},ensure_ascii=False)+'</script>'
class Tests(unittest.TestCase):
    def test_reviewed_canonical_source_correction_keeps_identity_and_access_guards(self):
        pid='listed:76bbcf9e17bcc4576edeab27'
        page='https://dermafactory.net/ko/products/cera-panthenol-8-intensive-cream'
        previous=page+'?variant=46485326332069'
        identity=checkpoint_identity({'id':pid,'brand':'더마팩토리','name':'더마팩토리 세라판테놀 8% 인텐시브 크림, 50ml, 1개','volume':None})
        record={'identity':identity,'page':page,'officialTitle':'세라판테놀 8% 인텐시브 크림 50ml','sourceMarket':'KR','canonicalSourceCorrection':{'previousPage':previous}}
        cfg={'page_hosts':['dermafactory.net'],'product_urls':{pid:page},'reviewed_title_sources':{pid:record}}
        policy={'더마팩토리':cfg}
        row={'status':'hold','reason':'canonical_mismatch','attempts':1,'matcherRevision':15,'identity':identity,'attemptedSource':previous,'diagnostic':{'requestedPageKey':list(page_key(previous)),'canonicalHost':'dermafactory.net','canonicalPath':urlsplit(page).path,'canonicalSku':None}}
        self.assertTrue(can_revisit(row,policy))
        for changes in ({'matcherRevision':16},{'attempts':5},{'reuseProhibited':True},{'takedownRequested':True},{'reason':'robots_disallowed'},{'reason':'http_403'},{'attemptedSource':page},{'diagnostic':{**row['diagnostic'],'canonicalPath':'/ko/products/different'}},{'identity':{**identity,'name':'다른 제품 50ml'}}):
            self.assertFalse(can_revisit({**row,**changes},policy))
        self.assertFalse(can_revisit(row,{'더마팩토리':{**cfg,'collectionAccessDenied':True}}))
        self.assertTrue(can_revisit(row,{'더마팩토리':{**cfg,'reviewed_title_sources':{pid:{**record,'officialTitle':'세라판테놀 8% 인텐시브 크림 80ml'}}}}))
        self.assertFalse(can_revisit(row,{'더마팩토리':{**cfg,'reviewed_title_sources':{pid:{**record,'officialTitle':'세라판테놀 8% 인텐시브 로션 80ml'}}}}))
        self.assertEqual(reviewed_title_source_product(identity,cfg,page)['volume'],'50ml')
        with self.assertRaises(Hold):
            candidate(identity,'<link rel="canonical" href="'+page+'">',previous)
        self.assertIsNone(identity['volume'])

    def test_secure_official_image_requires_live_same_file_https_evidence(self):
        page='https://dermafactory.net/ko/products/matrixyl-multi-wrinkle-serum-30ml'
        insecure='http://dermafactory.net/cdn/shop/files/1000x1000__15.jpg?v=1'
        secure=insecure.replace('http:','https:',1)
        cfg={'page_hosts':['dermafactory.net']}
        tag=lambda u: '<meta property="og:image:secure_url" content="'+u+'">'
        self.assertEqual(secure_official_image_url(insecure,tag(secure),page,cfg),secure)
        self.assertEqual(secure_official_image_url(insecure,'<img src="'+secure+'">',page,cfg),secure)
        for alternative in (secure.replace('dermafactory.net','other.example'),secure.replace('__15','__16'),secure.replace('v=1','v=2'),insecure):
            self.assertEqual(secure_official_image_url(insecure,tag(alternative),page,cfg),insecure)
        self.assertEqual(secure_official_image_url(insecure,'',page,cfg),insecure)
        self.assertEqual(secure_official_image_url(insecure,tag(secure),page,{'page_hosts':[]}),insecure)

    def test_secure_metadata_retry_only_for_unresolved_exact_identity(self):
        pid='listed:22640810b282f82d13a54082'
        page='https://dermafactory.net/ko/products/matrixyl-multi-wrinkle-serum-30ml'
        identity={'id':pid,'brand':'더마팩토리','name':'더마팩토리 매트릭실 멀티 링클 세럼, 30ml, 1개','volume':None}
        cfg={'page_hosts':['dermafactory.net'],'product_urls':{pid:page}}
        policy={'더마팩토리':cfg}
        row={'status':'hold','reason':'image_host_or_placeholder','attempts':1,'matcherRevision':14,'identity':identity,'diagnostic':{'observedImageHost':'dermafactory.net','observedImagePath':'/cdn/shop/files/1000x1000__15.jpg'}}
        self.assertTrue(can_revisit(row,policy))
        for changes in ({'matcherRevision':15},{'attempts':5},{'reason':'robots_disallowed'},{'reason':'http_403'},{'takedownRequested':True},{'reuseProhibited':True},{'identity':{**identity,'id':'listed:b3a9a9b81b1eed085f9af69b'}}):
            self.assertFalse(can_revisit({**row,**changes},policy))

    def test_spent_retry_budget_reopens_only_for_verified_correction_or_distinct_route(self):
        p={**P,'listingUrl':U}
        policy={P['brand']:{'page_hosts':['rataplan.co.kr']}}
        previous={'status':'hold','reason':'bundle_or_variant','matcherRevision':12,'attempts':5,
                  'identity':checkpoint_identity(p),'attemptedSource':U}
        self.assertEqual(collection_attempt_scope(p,previous,policy),(0,True,U))
        for reason in ('robots_disallowed','http_403','http_401','redirect_not_allowed'):
            self.assertEqual(collection_attempt_scope(p,{**previous,'reason':reason},policy),(5,False,U))
        self.assertEqual(collection_attempt_scope(p,{**previous,'matcherRevision':13},policy),(5,False,U))
        self.assertEqual(collection_attempt_scope(p,{**previous,'takedownRequested':True},policy),(5,False,U))
        self.assertFalse(collection_attempt_scope(p,previous,{P['brand']:{'collectionAccessDenied':True}})[1])
        alt='https://independent.example/product/113'
        entry={'identity':checkpoint_identity(p),'accessAllowed':True,'sourceType':'retailer','page':alt,
               'image_urls':['https://independent.example/image.jpg'],'accessEvidence':'https://independent.example/terms',
               'identityEvidence':alt,'checkedAt':'2026-12-12'}
        alternate={P['brand']:{'page_hosts':['rataplan.co.kr'],'collectionAccessDenied':True},'__retailer_products__':{p['id']:entry}}
        blocked={**previous,'reason':'http_403'}
        self.assertEqual(collection_attempt_scope(p,blocked,alternate),(0,True,alt))
        self.assertEqual(collection_attempt_scope(p,{**blocked,'attemptHistory':[{'source':alt,'attempts':5}]},alternate),(5,False,alt))
        self.assertFalse(collection_attempt_scope(p,blocked,{**alternate,'__retailer_products__':{p['id']:{**entry,'accessAllowed':False}}})[1])

    def test_biodance_exact_sku_alias_and_gallery(self):
        for pid,(sku,name,volume,prefix,image) in BIODANCE_GALLERY.items():
            url='https://www.biodance.co.kr/product/detail.html?product_no='+sku
            p={'id':pid,'brand':'바이오던스','name':name,'volume':volume,'listingUrl':url}
            title=prefix+' '+name.removeprefix('바이오던스 ') + (' 30ml' if sku=='671' else '')
            match(p,title,allow_missing_volume=True)
            if sku=='265': match(p,title,'60ea/140g')
            for other_size in ('100ml','20매'):
                match(p,title,other_size)
            with self.assertRaises(Hold): match({**p,'id':'listed:unrelated'},title,allow_missing_volume=True)
            with self.assertRaises(Hold): match(p,title+' 증정',allow_missing_volume=True)
            body=html(title,'https://www.biodance.co.kr/hero.png',url)+'<img src="'+image+'">'
            b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
            class Mock:
                def get(self,u,hosts,limit):
                    if u==url: return body.encode(),'text/html',u
                    if u!=image: raise AssertionError('wrong gallery image')
                    return b.getvalue(),'image/png',u
            policy={'바이오던스':{'page_hosts':['www.biodance.co.kr']}}
            v=collect(p,policy,Mock(),set(),set())
            self.assertEqual(v['image'],image)
            self.assertEqual(v['status'],'review_required')
            self.assertFalse(v['rightsConfirmed'])
            self.assertFalse(v['visualProductVerified'])
            self.assertTrue(can_revisit({'reason':'name_mismatch','matcherRevision':10,'identity':p,'attempts':1},policy))
            self.assertFalse(can_revisit({'reason':'name_mismatch','matcherRevision':11,'identity':p,'attempts':1},policy))
            body=html(title,'https://www.biodance.co.kr/hero.png',url)
            with self.assertRaisesRegex(Hold,'reviewed_gallery_image_missing'): collect(p,policy,Mock(),set(),set())
    def test_name_volume(self): match(P,'라타플랑 미나리 진정 세럼 50 ml')
    def test_other_volume_is_eligible_for_photo_review(self):
        match(P,'미나리 진정 세럼 100ml')
    def test_missing_volume_is_eligible_for_photo_review(self):
        match(P,'미나리 진정 세럼')
        match({**P,'volume':None},'미나리 진정 세럼')
    def test_capacity_independent_matching_keeps_formula_variant_distinct(self):
        p={**P,'name':'라타플랑 미나리 진정 세럼 5% 50ml'}
        match(p,'미나리 진정 세럼 5% 100ml')
        for title in ('미나리 진정 세럼 10% 100ml','미나리 진정 세럼 5% 리뉴얼 100ml','미나리 진정 크림 5% 100ml'):
            with self.assertRaises(Hold): match(p,title)
    def test_capacity_only_retry_is_bounded_and_never_bypasses_access(self):
        p={**P,'listingUrl':U}
        cfg={p['brand']:{'page_hosts':['rataplan.co.kr']}}
        row={'status':'hold','identity':checkpoint_identity(p),'attemptedSource':U,'reason':'volume_missing_or_mismatch','matcherRevision':16,'attempts':1}
        self.assertTrue(can_revisit(row,cfg))
        for bad in ({'matcherRevision':17},{'takedownRequested':True},{'reuseProhibited':True},{'reason':'http_403'},{'attempts':5}):
            self.assertFalse(can_revisit({**row,**bad},cfg))
        self.assertFalse(can_revisit(row,{p['brand']:{'collectionAccessDenied':True}}))
        self.assertTrue(can_revisit({**row,'reason':'product_identity_or_image_ambiguous'},cfg))
        self.assertFalse(can_revisit({**row,'reason':'product_identity_or_image_ambiguous'},{}))
    def test_other_name(self):
        with self.assertRaises(Hold): match(P,'미나리 진정 토너 50ml')
    def test_same_item_offer_only_exact_registered_page_is_reviewable(self):
        p={**P,'listingUrl':U}
        for title in ('[1+1] 미나리 진정 세럼 50ml','미나리 진정 세럼 50ml x 2','미나리 진정 세럼 50ml, 2개','미나리 진정 세럼 50ml 기획세트'):
            self.assertEqual(candidate(p,html(name=title),U)[0],I)
            with self.assertRaises(Hold): candidate(P,html(name=title),U)
        for title in ('미나리 진정 세럼 50ml + 토너 50ml 세트','미나리 진정 세럼 50ml 리필','미나리 진정 세럼 50ml 증정'):
            with self.assertRaises(Hold): candidate(p,html(name=title),U)
        for title in ('[1+1] 미나리 진정 세럼 100ml','[1+1] 미나리 진정 세럼'):
            self.assertEqual(candidate(p,html(name=title),U)[0],I)
        self.assertEqual(candidate({**p,'volume':None},html(name='[1+1] 미나리 진정 세럼 50ml'),U)[0],I)
        with self.assertRaises(Hold): candidate(p,html(name='[1+1] 미나리 진정 세럼 50ml',url=U.replace('113','114')),U)
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
        class Mock:
            def get(self,u,hosts,limit):
                if u==U: return html(name='[1+1] 미나리 진정 세럼 50ml').encode(),'text/html',u
                return b.getvalue(),'image/png',u
        policy={P['brand']:{'page_hosts':['rataplan.co.kr']}}
        v=collect(p,policy,Mock(),set(),set())
        self.assertEqual(v['status'],'review_required')
        self.assertFalse(v['visualProductVerified'])
        self.assertFalse(v['rightsConfirmed'])
        old={'identity':p,'reason':'bundle_or_variant','attempts':1,'matcherRevision':12}
        self.assertTrue(can_revisit(old,policy))
        self.assertFalse(can_revisit({**old,'matcherRevision':13},policy))
        self.assertFalse(can_revisit({**old,'reason':'http_403'},policy))
        self.assertFalse(can_revisit(old,{P['brand']:{'collectionAccessDenied':True}}))
    def test_bundle(self):
        with self.assertRaises(Hold): match(P,'미나리 진정 세럼 50ml x 2')
    def test_bounded_catalog_offers_are_review_only(self):
        policy={P['brand']:{'page_hosts':['rataplan.co.kr']}}
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
        for title in ('미나리 진정 세럼 50ml x 2','[1+1] 미나리 진정 세럼 50ml','미나리 진정 세럼 50ml, 2개','미나리 진정 세럼 50ml 기획','미나리 진정 세럼 100ml x 2'):
            p={**P,'name':title,'listingUrl':U}
            class Mock:
                def get(self,u,hosts,limit):
                    if u==U: return html(name=title).encode(),'text/html',u
                    return b.getvalue(),'image/png',u
            with self.assertRaisesRegex(Hold,'bundle_or_variant'): match(p,title,allow_missing_volume=True)
            self.assertEqual(collection_source(p,policy),U)
            v=collect(p,policy,Mock(),set(),set())
            self.assertEqual(v['name'],title)
            self.assertEqual(v['id'],p['id'])
            self.assertEqual(v['status'],'review_required')
            self.assertTrue(v['saleOfferReviewRequired'])
            self.assertFalse(v['visualProductVerified'])
            self.assertFalse(v['rightsConfirmed'])
            prev={'status':'hold','identity':checkpoint_identity(p),'reason':'bundle_or_variant','attempts':1,'matcherRevision':13}
            self.assertTrue(can_revisit(prev,policy))
            self.assertFalse(can_revisit({**prev,'matcherRevision':14},policy))
        for title in ('미나리 진정 세럼 50ml + 증정','미나리 진정 세럼 50ml + 토너 50ml 세트','미나리 진정 세럼 50ml 리필'):
            p={**P,'name':title,'listingUrl':U}
            self.assertIsNone(collection_source(p,policy))
            with self.assertRaisesRegex(Hold,'bundle_or_variant'): collect(p,{},None,set(),set())
        for title in ('더블 콜라겐 에센스 50ml','미나리 진정 세럼 50ml, 1개','선크림 SPF50+ 50ml','토너 패드 60매'):
            self.assertFalse(explicit_non_single_offer(title))
    def test_catalog_offer_does_not_accept_wrong_product(self):
        p={**P,'name':'[1+1] 미나리 진정 세럼 50ml','listingUrl':U}
        policy={P['brand']:{'page_hosts':['rataplan.co.kr']}}
        for title in ('미나리 진정 토너 50ml','미나리 진정 세럼 50ml + 토너 50ml 세트'):
            class Mock:
                def get(self,u,hosts,limit):
                    if u==U: return html(name=title).encode(),'text/html',u
                    raise AssertionError('unmatched image must not be fetched')
            with self.assertRaises(Hold): collect(p,policy,Mock(),set(),set())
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
    def test_labelled_volume_from_official_table(self):
        page=html(name='미나리 진정 세럼')+'<table><tr><th>내용물의 용량</th><td>50ml</td></tr></table>'
        self.assertEqual(candidate(P,page,U)[0],I)
    def test_different_size_in_table_does_not_block_photo_review(self):
        page=html()+'<table><tr><th>용량</th><td>100ml</td></tr></table>'
        self.assertEqual(candidate(P,page,U)[0],I)
    def test_other_sku_even_with_labelled_metadata(self):
        page=html(url=U.replace('113','114'))+'<table><tr><th>상품명</th><td>미나리 진정 세럼</td></tr><tr><th>용량</th><td>50ml</td></tr></table>'
        page+='<meta property="og:image" content="'+I+'">'
        with self.assertRaises(Hold): candidate(P,page,U)
    def test_unicode_url_and_sku_preserved(self):
        url='https://rataplan.co.kr/product/미나리-세럼/113/?product_no=113'
        self.assertIn('%EB',encoded_url(url))
        self.assertEqual(encoded_url(encoded_url(url)),encoded_url(url))
        self.assertEqual(page_key(url),page_key(U))
    def test_known_graymelin_label_not_variant(self):
        p={**P,'brand':'그레이멜린','name':'그레이멜린 쑥 퓨어 세럼'}
        match(p,'쑥 퓨어 세럼 50ml [수분진정]')
        with self.assertRaises(Hold): match(p,'쑥 퓨어 세럼 50ml [리필]')
        match(p,'쑥 퓨어 세럼 100ml [수분진정]')
    def test_mime_mismatch_is_held(self):
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
        with self.assertRaisesRegex(Hold,'image_mime_mismatch'):
            inspect_image(b.getvalue(),'image/jpeg')
    def test_parser_retry_not_access_bypass(self):
        self.assertTrue(can_revisit({'reason':'name_mismatch','attempts':1,'matcherRevision':1}))
        for reason in ('robots_disallowed','http_403','http_429','image_mime_mismatch'):
            self.assertFalse(can_revisit({'reason':reason,'attempts':1,'matcherRevision':1}))
        self.assertFalse(can_revisit({'reason':'name_mismatch','attempts':5,'matcherRevision':1}))

    def test_relaxed_missing_volume_stays_review_candidate(self):
        self.assertEqual(candidate(P,html(name='미나리 진정 세럼'),U,allow_missing_volume=True),
                         (I,'미나리 진정 세럼','jsonld_product_volume_pending'))
        self.assertEqual(candidate(P,html(name='미나리 진정 세럼 100ml'),U)[0],I)
        for title in ('미나리 진정 토너','미나리 진정 세럼 세트'):
            with self.assertRaises(Hold):
                candidate(P,html(name=title),U,allow_missing_volume=True)

    def test_relaxed_volume_requires_explicit_same_product(self):
        with self.assertRaises(Hold):
            candidate(P,html(name='미나리 진정 세럼',url=U.replace('113','114')),U,allow_missing_volume=True)
        self.assertEqual(page_key(U),page_key('https://rataplan.co.kr/product/serum/113/'))
        self.assertNotEqual(page_key(U),page_key('https://rataplan.co.kr/product/serum/114/'))
        self.assertIsNone(explicit_sku('https://rataplan.co.kr/product/serum/113/?product_no=114'))

    def test_exact_registered_official_sku_can_record_observed_size_pending(self):
        p={**P,'volume':None,'listingUrl':U}
        self.assertEqual(candidate(p,html(),U,allow_missing_volume=True)[2],'jsonld_product_volume_pending')
        # Size metadata can be absent, different, or list several options.
        for title in ('미나리 진정 세럼 50ml 100ml','미나리 진정 세럼','미나리 진정 세럼 100ml'):
            self.assertEqual(candidate(p,html(name=title),U)[0],I)
        for bad in ('미나리 진정 토너 50ml','미나리 진정 세럼 50ml + 토너 50ml 세트','미나리 진정 세럼 리뉴얼 50ml'):
            with self.assertRaises(Hold): candidate(p,html(name=bad),U)
        for other in ({**p,'volume':'100ml'},{**p,'name':P['name']+' 25ml'}):
            self.assertEqual(candidate(other,html(),U)[0],I)
        with self.assertRaises(Hold): candidate(p,html(url=U.replace('113','114')),U)
        meta='<meta property="og:title" content="미나리 진정 세럼"><meta property="og:image" content="'+I+'">'
        table='<table><tr><th>상품명</th><td>미나리 진정 세럼</td></tr><tr><th>용량</th><td>50ml</td></tr></table>'
        self.assertTrue(candidate(p,meta+table,U)[2].endswith('volume_pending'))
        self.assertEqual(candidate(p,html(name='미나리 진정 세럼 100ml')+meta+table,U)[0],I)
        policy={p['brand']:{'page_hosts':['rataplan.co.kr']}}
        row={'reason':'volume_missing_or_mismatch','attempts':1,'matcherRevision':16,'identity':p}
        self.assertTrue(can_revisit(row,policy))
        self.assertFalse(can_revisit({**row,'matcherRevision':17},policy))
        self.assertFalse(can_revisit({**row,'attempts':5},policy))
        self.assertFalse(can_revisit({**row,'reason':'robots_disallowed'},policy))
        self.assertFalse(can_revisit(row,{p['brand']:{'page_hosts':['rataplan.co.kr'],'collectionAccessDenied':True}}))

    def test_no_catalog_volume_and_mime_discrepancy_are_recorded(self):
        b=io.BytesIO(); Image.new('RGB',(200,200),'white').save(b,'PNG')
        class Mock:
            def get(self,url,hosts,limit):
                return (html(name='미나리 진정 세럼').encode(),'text/html',url) if url==U else (b.getvalue(),'image/jpeg',url)
        p={k:v for k,v in P.items() if k!='volume'}
        p['listingUrl']=U
        v=collect(p,{'라타플랑':{'page_hosts':['rataplan.co.kr']}},Mock(),set(),set())
        self.assertIsNone(v['volume'])
        self.assertTrue(v['volumeEvidencePending'])
        self.assertTrue(v['mimeMismatch'])
        self.assertEqual(v['decodedFormat'],'PNG')
        self.assertTrue(v['lightBorderHint'])
        self.assertFalse(v['visualProductVerified'])
        self.assertFalse(v['rightsConfirmed'])
        self.assertEqual(v['status'],'review_required')

    def test_missing_volume_bug_revisit_is_bounded(self):
        previous={'reason':'invalid_record_or_metadata:KeyError','matcherRevision':3,'identity':{'volume':None},'attempts':2}
        self.assertTrue(can_revisit(previous))
        self.assertFalse(can_revisit({**previous,'matcherRevision':4}))
        self.assertFalse(can_revisit({**previous,'attempts':5}))
        self.assertFalse(can_revisit({**previous,'identity':{'volume':'50ml'}}))
        self.assertFalse(can_revisit({**previous,'reason':'robots_disallowed'}))

    def test_canonical_diagnostics_preserve_conflicting_sku_hold(self):
        page=html()+'<link rel="canonical" href="'+U.replace('113','114')+'">'
        with self.assertRaises(Hold) as caught: candidate(P,page,U)
        self.assertEqual(str(caught.exception),'canonical_mismatch')
        self.assertEqual(failure(1,caught.exception)['diagnostic']['canonicalSku'],'114')
    def test_diagnostic_retries_once_and_never_bypass_access_denial(self):
        self.assertTrue(can_revisit({'reason':'canonical_mismatch','attempts':2,'matcherRevision':4}))
        self.assertFalse(can_revisit({'reason':'canonical_mismatch','attempts':2,'matcherRevision':5,'diagnostic':{'canonicalSku':'114'}}))
        self.assertFalse(can_revisit({'reason':'http_403','attempts':1,'matcherRevision':4}))
    def test_unknown_image_host_records_evidence_without_fetching(self):
        external='https://unknown.example/product.jpg'
        class Mock:
            def get(self,url,hosts,limit):
                if url!=U: raise AssertionError('unapproved image host fetched')
                return (html(image=external).encode(),'text/html',url)
        with self.assertRaises(Hold) as caught:
            collect({**P,'listingUrl':U},{'라타플랑':{'page_hosts':['rataplan.co.kr']}},Mock(),set(),set())
        self.assertEqual(failure(1,caught.exception)['diagnostic']['observedImageHost'],'unknown.example')
    def test_maxclinic_verified_alias_metadata_only(self):
        a='https://maxclinic.com/product/detail.html?product_no=1074'
        b='https://www.maxclinic.co.kr/product/detail.html?product_no=1074'
        self.assertEqual(page_key(a),page_key(b))
        self.assertNotEqual(page_key(a),page_key(b.replace('1074','1076')))
        self.assertFalse(allowed(b,{'maxclinic.com'}))
        self.assertNotEqual(page_key(a),page_key('https://example.com/product/detail.html?product_no=1074'))
        p={**P,'brand':'맥스클리닉','name':'맥스클리닉 타임리턴 멜라토닌 크림','volume':'50g'}
        match(p,'[만족도 1위/기미잡티 케어] 타임리턴 멜라토닌 크림 50g')
        match(p,'[만족도 1위/기미잡티 케어] 타임리턴 멜라토닌 크림 25g')
    def test_scoped_cdn_allows_only_observed_store_path(self):
        cfg={'page_hosts':['nots.co.kr'],'image_path_prefixes':{'ecimg.cafe24img.com':['/tenant/nots/web/product/']}}
        self.assertTrue(allowed_image('https://ecimg.cafe24img.com/tenant/nots/web/product/big/a.png',cfg))
        for path in ('/tenant/other/web/product/a.png','/tenant/nots/web/product/../a.png','/tenant/nots/web/product/%2e%2e/a.png'):
            self.assertFalse(allowed_image('https://ecimg.cafe24img.com'+path,cfg))
        row={'reason':'image_host_or_placeholder','attempts':4,'matcherRevision':5,'identity':{'brand':'낫츠'},'diagnostic':{'observedImageHost':'ecimg.cafe24img.com','observedImagePath':'/tenant/nots/web/product/big/a.png'}}
        self.assertTrue(can_revisit(row,{'낫츠':cfg}))
        self.assertFalse(can_revisit({**row,'attempts':5},{'낫츠':cfg}))
        self.assertFalse(can_revisit(row,{'낫츠':{**cfg,'collectionAccessDenied':True}}))
    def test_source_gap_report_does_not_trust_retail_hosts_or_count_existing_images(self):
        a={**P,'id':'listed:a','brand':'미등록','listingUrl':'https://retailer.example/item/1'}
        b={**a,'id':'listed:b','officialUrl':'https://brand.example/product/1'}
        c={**a,'id':'listed:c','image':'https://existing.example/photo.jpg'}
        d={**a,'id':'listed:d'}
        report=source_gap_report([a,b,c,d],{}, {}, {'listed:d'})
        self.assertEqual(report[0]['count'],2)
        self.assertEqual(report[0]['officialUrlCandidates'],{'brand.example':1})
        self.assertEqual(report[0]['listingHosts'],{'retailer.example':2})
        self.assertIsNone(collection_source(b,{}))

    def retailer_fixture(self):
        page='https://shop.example/product/serum/123/'
        image='https://cdn.example/assets/123.png'
        p={**P,'listingUrl':page}
        e={'identity':checkpoint_identity(p),'page':page,'image_urls':[image],'gtin':'8801234567893','sourceType':'retailer','accessAllowed':True,'accessEvidence':'https://shop.example/terms','identityEvidence':'https://brand.example/barcode','checkedAt':'2026-12-05','publicationAllowed':False}
        n={'@type':'Product','url':page,'brand':{'name':p['brand']},'gtin13':e['gtin'],'name':p['name']+' 50ml','image':image}
        return p,e,n
    def test_reviewed_search_intake_is_exact_review_only_and_decodes(self):
        p,e,n=self.retailer_fixture()
        r={'id':p['id'],'page':e['page'],'image':e['image_urls'][0],
           'status':'collection_source_reviewed','directImageReviewed':True,
           'productIdentityMatched':True,'productIdentifiable':True,
           'publicationAllowed':False,'reviewedCollectionSource':e}
        original={}
        result,ids=reuse_reviewed_search_sources([p],original,{'records':[r]})
        self.assertEqual(ids,[p['id']])
        self.assertEqual(original,{})
        self.assertEqual(collection_source(p,result),e['page'])
        buf=io.BytesIO(); Image.new('RGB',(200,200),'white').save(buf,'PNG')
        class Mock:
            def get(self,url,hosts,limit):
                if url==e['page']: return ('<script type="application/ld+json">'+json.dumps(n)+'</script>').encode(),'text/html',url
                if url!=e['image_urls'][0]: raise AssertionError('unexpected image')
                return buf.getvalue(),'image/png',url
        v=collect(p,result,Mock(),set(),set())
        self.assertEqual(v['status'],'review_required')
        self.assertFalse(v['rightsConfirmed'])
        self.assertFalse(v['visualProductVerified'])
        for bad in ({'status':'candidate_source_review'},{'directImageReviewed':False},
                    {'productIdentityMatched':False},{'publicationAllowed':True},{'binaryHashVerified':True},
                    {'restriction':'commercial copying prohibited'},
                    {'reviewedCollectionSource':{**e,'accessAllowed':False}},
                    {'reviewedCollectionSource':{**e,'identity':{**e['identity'],'id':'listed:other'}}},
                    {'reviewedCollectionSource':{**e,'image_urls':['https://cdn.example/wrong.png']}}):
            self.assertEqual(reuse_reviewed_search_sources([p],{}, {'records':[{**r,**bad}]})[1],[])
        blocked={**r,'id':'listed:other','status':'explicit_source_restriction'}
        self.assertEqual(reuse_reviewed_search_sources([p],{}, {'records':[blocked,r]})[1],[])
        different_query={**blocked,'image':r['image']+'?new=1','page':'https://other.example/other'}
        self.assertEqual(reuse_reviewed_search_sources([p],{}, {'records':[different_query,r]})[1],[])
        prior={'__retailer_products__':{p['id']:e}}
        self.assertEqual(reuse_reviewed_search_sources([p],prior,{'records':[r]}),(prior,[]))


    def test_reviewed_alternative_can_use_new_exact_route_without_overwriting_old_evidence(self):
        p,e,n=self.retailer_fixture()
        p={**p,'officialUrl':U}
        e={**e,'identity':checkpoint_identity(p)}
        policy={p['brand']:{'page_hosts':['rataplan.co.kr']}}
        r={'id':p['id'],'page':e['page'],'image':e['image_urls'][0],
           'status':'collection_source_reviewed','directImageReviewed':True,
           'productIdentityMatched':True,'productIdentifiable':True,
           'publicationAllowed':False,'reviewedCollectionSource':e}
        prev={'status':'review_required','page':U,'image':I,'sha256':'a'*64,
              'identity':checkpoint_identity(p),'attempts':5,'attemptedSource':U}
        old={p['id']:prev}
        self.assertEqual(reuse_reviewed_search_sources([p],policy,{'records':[r]})[1],[])
        alternate,ids=reviewed_search_alternative_policy([p],policy,{'records':[r]},old,{})
        self.assertEqual(ids,[p['id']])
        self.assertEqual(collection_source(p,policy),U)
        self.assertEqual(collection_source(p,alternate),e['page'])
        buf=io.BytesIO(); Image.new('RGB',(200,200),'white').save(buf,'PNG')
        class Mock:
            def get(self,url,hosts,limit):
                if url==e['page']: return ('<script type="application/ld+json">'+json.dumps(n)+'</script>').encode(),'text/html',url
                if url!=e['image_urls'][0]: raise AssertionError('unexpected source')
                return buf.getvalue(),'image/png',url
        v=collect(p,alternate,Mock(),{I},{'a'*64})
        self.assertEqual(v['status'],'review_required')
        self.assertFalse(v['rightsConfirmed'])
        failed=record_alternative_attempt(prev,{'status':'hold','reason':'http_403','attempts':1},e['page'])
        self.assertEqual(failed['image'],I)
        self.assertEqual(failed['sha256'],'a'*64)
        self.assertEqual(failed['status'],'review_required')
        self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r]},{p['id']:failed},{})[1],[])
        success=record_alternative_attempt(prev,{**v,'attempts':1},e['page'])
        self.assertEqual(success['previousCandidates'][0]['image'],I)
        self.assertEqual(success['image'],e['image_urls'][0])
        self.assertFalse(success['rightsConfirmed'])
        self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r]},{p['id']:success},{})[1],[])

    def test_reviewed_alternative_retains_safety_gates(self):
        p,e,_=self.retailer_fixture()
        p={**p,'officialUrl':U}
        e={**e,'identity':checkpoint_identity(p)}
        r={'id':p['id'],'page':e['page'],'image':e['image_urls'][0],
           'status':'collection_source_reviewed','directImageReviewed':True,
           'productIdentityMatched':True,'productIdentifiable':True,
           'publicationAllowed':False,'reviewedCollectionSource':e}
        policy={p['brand']:{'page_hosts':['rataplan.co.kr']}}
        prev={'status':'review_required','page':U,'image':I,'sha256':'a'*64,
              'identity':checkpoint_identity(p),'attempts':2,'attemptedSource':U}
        for changes in ({'takedownRequested':True},{'reuseProhibited':True},{'identity':{**prev['identity'],'name':'different'}}):
            self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r]},{p['id']:{**prev,**changes}}, {})[1],[])
        for bad in ({'status':'candidate_source_review'},{'productIdentityMatched':False},{'restriction':'prohibited'}):
            self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[{**r,**bad}]},{p['id']:prev},{})[1],[])
        self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r]},{p['id']:prev},{p['id']:{'image':I,'status':'visual_verified'}})[1],[])
        # Explicitly unresolved receipts do not block an independent collection
        # route. They remain immutable and cannot authorize publication.
        for rights in (None,'unverified'):
            receipt={'image':I,'status':'visual_verified','rightsConfirmed':False,
                     'publicationAllowed':False,'rightsStatus':rights,'sourcePage':U}
            approvals={p['id']:receipt}
            before=json.dumps(approvals,sort_keys=True)
            self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r]},{p['id']:prev},approvals)[1],[p['id']])
            self.assertEqual(json.dumps(approvals,sort_keys=True),before)
            for flag in ('rightsConfirmed','publicationAllowed','takedownRequested','reuseProhibited','collectionAccessDenied'):
                blocked_receipt={**receipt,flag:True}
                self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r]},{p['id']:prev},{p['id']:blocked_receipt})[1],[])
        denied={**r,'status':'explicit_source_restriction'}
        self.assertEqual(reviewed_search_alternative_policy([p],policy,{'records':[r,denied]},{p['id']:prev},{})[1],[])

    def test_search_preview_history_does_not_grant_access(self):
        p,e,_=self.retailer_fixture()
        r={'id':p['id'],'page':e['page'],'image':e['image_urls'][0],'status':'candidate_source_review'}
        policy,ids=reuse_reviewed_search_sources([p],{}, {'records':[r]})
        self.assertEqual(ids,[])
        report=source_research_queue([p],{},policy,set(),{},[{}, {'records':[r]}])
        self.assertEqual(report['total'],1)
        row=report['rows'][0]
        self.assertIn(e['page'],row['previousReferenceUrls'])
        self.assertIn(e['image_urls'][0],row['previousReferenceUrls'])
        self.assertFalse(row['collectionAuthorized'])
        self.assertFalse(row['publicationAllowed'])

    def test_retailer_scope_and_official_priority(self):
        p,e,n=self.retailer_fixture()
        policy={'__retailer_products__':{p['id']:e}}
        self.assertEqual(collection_source(p,policy),e['page'])
        self.assertIsNone(collection_source({**p,'id':'listed:other'},policy))
        self.assertIsNone(collection_source({**p,'volume':'100ml'},policy))
        self.assertIsNone(collection_source(p,{'__retailer_products__':{p['id']:{**e,'accessAllowed':False}}}))
        self.assertIsNone(collection_source(p,{'__retailer_products__':{p['id']:{**e,'gtin':'8801234567890'}}}))
        no_barcode={k:v for k,v in e.items() if k!='gtin'}
        self.assertEqual(collection_source(p,{'__retailer_products__':{p['id']:no_barcode}}),e['page'])
        p={**p,'officialUrl':U}
        self.assertEqual(collection_source(p,{**policy,p['brand']:{'page_hosts':['rataplan.co.kr']}}),U)
        self.assertIsNone(collection_source(p,{**policy,p['brand']:{'collectionAccessDenied':True}}))
    def test_denied_official_host_allows_only_independently_verified_retailer(self):
        p,e,n=self.retailer_fixture()
        p={**p,'officialUrl':U}
        e={**e,'identity':checkpoint_identity(p)}
        denied={'page_hosts':['rataplan.co.kr'],'image_hosts':['assets.rataplan.co.kr'],'collectionAccessDenied':True}
        policy={p['brand']:denied,'__retailer_products__':{p['id']:e}}
        self.assertEqual(collection_source(p,policy),e['page'])
        buf=io.BytesIO(); Image.new('RGB',(200,200),'white').save(buf,'PNG')
        requested=[]
        class Mock:
            def get(self,url,hosts,limit):
                requested.append(url)
                if url==e['page']:
                    return ('<script type="application/ld+json">'+json.dumps(n)+'</script>').encode(),'text/html',url
                return buf.getvalue(),'image/png',url
        v=collect(p,policy,Mock(),set(),set())
        self.assertEqual(requested,[e['page'],e['image_urls'][0]])
        self.assertEqual(v['status'],'review_required')
        self.assertFalse(v['rightsConfirmed'])
        for bad in ({**e,'accessAllowed':False},{**e,'image_urls':['https://assets.rataplan.co.kr/p.png']},
                    {**e,'page':'https://m.rataplan.co.kr/product/123'}):
            self.assertIsNone(collection_source(p,{**policy,'__retailer_products__':{p['id']:bad}}))

    def test_retailer_exact_identity_and_decode_without_publication(self):
        p,e,n=self.retailer_fixture()
        policy={'__retailer_products__':{p['id']:e}}
        buf=io.BytesIO(); Image.new('RGB',(200,200),'white').save(buf,'PNG')
        class Mock:
            def get(self,url,hosts,limit):
                if url==e['page']: return ('<script type="application/ld+json">'+json.dumps(n,ensure_ascii=False)+'</script>').encode(),'text/html',url
                if url!=e['image_urls'][0]: raise AssertionError('unapproved image fetched')
                return buf.getvalue(),'image/png',url
        v=collect(p,policy,Mock(),set(),set())
        self.assertEqual(v['sourceType'],'retailer'); self.assertEqual(v['status'],'review_required')
        self.assertFalse(v['rightsConfirmed']); self.assertFalse(v['visualProductVerified'])
        no_barcode={k:v for k,v in e.items() if k!='gtin'}
        original=n.pop('gtin13')
        try:
            optional=collect(p,{'__retailer_products__':{p['id']:no_barcode}},Mock(),set(),set())
            self.assertEqual(optional['method'],'retailer_identity_jsonld_review')
            self.assertFalse(optional['visualProductVerified'])
        finally:
            n['gtin13']=original
        # One reviewed source suffices; no extra structured product URL is needed.
        original_url=n.pop('url')
        try:
            self.assertEqual(collect(p,policy,Mock(),set(),set())['status'],'review_required')
        finally:
            n['url']=original_url
        original_title=n['name']
        try:
            for title in ('[1+1] '+original_title, original_title+' 기획', original_title+' x 2'):
                n['name']=title
                v=collect(p,policy,Mock(),set(),set())
                self.assertEqual(v['method'],'retailer_same_item_offer_review')
                self.assertEqual(v['status'],'review_required')
                self.assertFalse(v['visualProductVerified'])
                self.assertFalse(v['rightsConfirmed'])
        finally:
            n['name']=original_title
        for key,value in [('gtin13','8801234567890'),('brand','다른브랜드'),('name',p['name']+' 50ml + 다른제품 30ml 증정'),('url',e['page'].replace('123','124')),('image','https://cdn.example/assets/other.png')]:
            original=n[key]; n[key]=value
            with self.assertRaises(Hold): collect(p,policy,Mock(),set(),set())
            n[key]=original

    def test_retailer_title_volume_without_catalog_field_is_review_only(self):
        p,e,n=self.retailer_fixture()
        p={**p,'name':p['name']+' 50ml','volume':None}
        e={**e,'identity':checkpoint_identity(p)}
        policy={'__retailer_products__':{p['id']:e}}
        buf=io.BytesIO(); Image.new('RGB',(200,200),'white').save(buf,'PNG')
        class Mock:
            def get(self,url,hosts,limit):
                if url==e['page']:
                    return ('<script type="application/ld+json">'+json.dumps(n)+'</script>').encode(),'text/html',url
                return buf.getvalue(),'image/png',url
        self.assertEqual(collection_source(p,policy),e['page'])
        v=collect(p,policy,Mock(),set(),set())
        self.assertEqual(v['status'],'review_required')
        self.assertIsNone(v['volume'])
        self.assertTrue(v['volumeEvidencePending'])
        self.assertFalse(v['visualProductVerified'])
        n['name']='[1+1] '+p['name']
        self.assertEqual(collect(p,policy,Mock(),set(),set())['method'],'retailer_same_item_offer_review_volume_pending')
        for title in (p['name'].replace('50ml','100ml'),p['name'].replace('50ml',''),p['name']+' 100ml'):
            n['name']=title
            self.assertEqual(collect(p,policy,Mock(),set(),set())['status'],'review_required')
        bad={**p,'name':p['name']+' + 토너 증정'}
        self.assertIsNone(collection_source(bad,{'__retailer_products__':{p['id']:{**e,'identity':checkpoint_identity(bad)}}}))
        self.assertIsNone(p['volume'])

    def test_catalog_title_capacity_is_metadata_only(self):
        p={**P,'name':P['name']+' 50ml','volume':None}
        self.assertEqual(candidate(p,html(),U,allow_missing_volume=True)[2],'jsonld_product_volume_pending')
        self.assertEqual(candidate(p,html(name='미나리 진정 세럼 100ml'),U)[0],I)
        self.assertEqual(candidate(p,html(),U,allow_missing_volume=False)[0],I)
        for title in ('미나리 진정 세럼 50ml 100ml','미나리 진정 세럼 50ml 더블 기획'):
            self.assertFalse(catalog_title_volume({**p,'name':title}))
        row={'reason':'volume_missing_or_mismatch','attempts':1,'matcherRevision':6,'identity':{**p,'listingUrl':U}}
        self.assertTrue(can_revisit(row))
        self.assertFalse(can_revisit({**row,'matcherRevision':17}))
        self.assertFalse(can_revisit({**row,'attempts':5}))
        self.assertFalse(can_revisit({**row,'reason':'robots_disallowed'}))
        self.assertFalse(can_revisit(row,{'라타플랑':{'collectionAccessDenied':True}}))

    def test_lindsay_canonical_alias_metadata_only(self):
        u='https://lindsayshop.com/product/detail.html?product_no=2332'
        v='https://lindsay.co.kr/product/아줄렌크림/2332/'
        self.assertEqual(page_key(u),page_key(v))
        self.assertNotEqual(page_key(u),page_key(v.replace('2332','2333')))
        self.assertFalse(allowed(v,{'lindsayshop.com'}))
        row={'reason':'canonical_mismatch','attempts':1,'matcherRevision':6,'identity':{'brand':'린제이'},'diagnostic':{'requestedPageKey':['lindsayshop.com','2332'],'canonicalHost':'lindsay.co.kr','canonicalSku':'2332'}}
        self.assertTrue(can_revisit(row))
        self.assertFalse(can_revisit({**row,'matcherRevision':17}))
        self.assertFalse(can_revisit({**row,'diagnostic':{**row['diagnostic'],'canonicalSku':'2333'}}))

if __name__=='__main__': unittest.main()


class SourceDiscoveryPlanTests(unittest.TestCase):
    def test_offline_plan_is_not_host_permission(self):
        p={**P,'listingUrl':U,'category':'serum'}
        registry={'market':'KR','provenance':'official_listing_identity_only','products':[{'id':'lookup:rataplan:113','brand':P['brand'],'officialUrl':U}]}
        policy={}
        plan=source_discovery_plan([p],{},policy,set(),registry,[])
        self.assertEqual(plan[0]['rows'][0]['id'],p['id'])
        self.assertEqual(plan[0]['count'],1)
        self.assertFalse(plan[0]['publicationAllowed'])
        self.assertIsNone(collection_source(p,policy))
        self.assertEqual(source_discovery_plan([p],{}, {P['brand']:{'collectionAccessDenied':True}},set(),registry,[]),[])
        self.assertEqual(source_discovery_plan([{**p,'listingUrl':'https://retailer.example/product/113/'}],{},policy,set(),registry,[]),[])
        self.assertEqual(source_discovery_plan([p],{},policy,{p['id']},registry,[]),[])
        self.assertEqual(source_discovery_plan([{**p,'image':I}],{},policy,set(),registry,[]),[])
    def test_plan_reviews_bounded_offer_but_excludes_mixed(self):
        p={**P,'name':'[1+1] 미나리 진정 세럼 50ml','listingUrl':U}
        directory=[{'brand':P['brand'],'catalogUrl':'https://rataplan.co.kr/product/list.html?cate_no=5'}]
        plan=source_discovery_plan([p],{}, {},set(),{},directory)
        self.assertEqual(plan[0]['rows'][0]['id'],p['id'])
        self.assertFalse(plan[0]['publicationAllowed'])
        self.assertEqual(source_discovery_plan([{**p,'name':'미나리 진정 세럼 50ml + 토너 50ml 세트'}],{}, {},set(),{},directory),[])
    def test_registry_hint_needs_explicit_product_page(self):
        p={**P,'listingUrl':'https://rataplan.co.kr/category/serum/5/'}
        directory=[{'brand':P['brand'],'catalogUrl':'https://rataplan.co.kr/product/list.html?cate_no=5'}]
        self.assertEqual(source_discovery_plan([p],{}, {},set(),{},directory),[])


class SourceResearchQueueTests(unittest.TestCase):
    def test_research_includes_blocked_registered_source_without_authorization(self):
        p={**P,'category':'serum','listingUrl':U}
        fresh={**p,'id':'listed:fresh','listingUrl':'https://retailer.example/product/42'}
        policy={P['brand']:{'page_hosts':['rataplan.co.kr']}}
        self.assertIsNotNone(collection_source(p,policy))
        self.assertEqual(source_research_queue([p],{},policy,set(),{}, {})['total'],0)
        q=source_research_queue([p,fresh],{},policy,set(),{}, {},limit=2,recovery_ids={p['id']})
        self.assertEqual(q['recoveryResearchCount'],1)
        self.assertEqual(len(q['rows']),2)
        row=q['rows'][0]
        self.assertEqual(row['id'],p['id'])
        self.assertEqual(row['action'],'find_independent_alternative_source')
        self.assertIn(U,row['previousReferenceUrls'])
        self.assertFalse(row['collectionAuthorized'])
        self.assertFalse(row['publicationAllowed'])
        self.assertFalse(q['rows'][1]['recoveryResearch'])

    def test_missing_retailer_only_rows_are_actionable_without_permission(self):
        p={**P,'category':'serum','listingUrl':'https://retailer.example/product/42'}
        q=source_research_queue([p],{}, {},set(),{}, {})
        self.assertEqual(q['total'],1)
        row=q['rows'][0]
        self.assertEqual(row['action'],'find_exact_product_source')
        self.assertFalse(row['collectionAuthorized'])
        self.assertFalse(row['publicationAllowed'])
        self.assertIsNone(collection_source(p,{}))

    def test_exact_catalog_hint_is_not_automatic_cross_id_approval(self):
        p={**P,'category':'serum','listingUrl':'https://retailer.example/product/42'}
        official={**p,'id':'lookup:rataplan:113','officialUrl':U,'sourceMarket':'KR'}
        expansion={'market':'KR','provenance':'official_listing_identity_only','products':[official]}
        q=source_research_queue([p],{}, {},set(),expansion,{})
        self.assertEqual(q['rows'][0]['referenceCandidates'],[U])
        self.assertFalse(q['rows'][0]['collectionAuthorized'])
        self.assertEqual(source_research_queue([{**p,'volume':'30ml'}],{}, {},set(),expansion,{})['rows'][0]['referenceCandidates'],[U])
        previous={'round':{'records':{p['id']:{'sourcePage':U}}}}
        row=source_research_queue([p],{}, {},set(),expansion,previous)['rows'][0]
        self.assertEqual(row['referenceCandidates'],[])
        self.assertEqual(row['action'],'find_independent_alternative_source')

    def test_reuses_current_reference_fields_without_authorizing_collection(self):
        p={**P,'category':'serum','listingUrl':'https://retailer.example/product/42'}
        other={**p,'id':'listed:unrelated'}
        image='https://images.example/one.jpg'
        secondary='https://retailer.example/reference/42'
        prior={'round':{'records':{p['id']:{'referencePage':U,'referenceImage':image,
               'sourceReferences':[{'url':secondary}], 'originalCandidate':{'page':U,'image':image}}}}}
        q=source_research_queue([p,other],{}, {},set(),{},prior)
        rows={r['id']:r for r in q['rows']}
        self.assertEqual(rows[p['id']]['previousReferenceUrls'],sorted([U,image,secondary]))
        self.assertEqual(rows[p['id']]['action'],'find_independent_alternative_source')
        self.assertEqual(rows[other['id']]['previousReferenceUrls'],[])
        self.assertEqual(rows[other['id']]['action'],'find_exact_product_source')
        for row in rows.values():
            self.assertFalse(row['collectionAuthorized'])
            self.assertFalse(row['publicationAllowed'])

    def test_reuses_plural_pages_and_image_links_from_legacy_product_records(self):
        p={**P,'category':'serum','listingUrl':'https://retailer.example/product/42'}
        other={**p,'id':'listed:unrelated'}
        image='https://images.example/one.jpg'
        linked='https://images.example/one-original.jpg'
        foreign='https://images.example/unrelated.jpg'
        prior={'round':{'records':[{'id':p['id'],'officialPages':[U],
               'images':[{'url':image,'linkedUrl':linked},{'id':other['id'],'url':foreign}],
               'unrelated':{'url':'https://example.org/irrelevant'}}]}}
        rows={r['id']:r for r in source_research_queue([p,other],{}, {},set(),{},prior)['rows']}
        self.assertEqual(rows[p['id']]['previousReferenceUrls'],sorted([U,image,linked]))
        self.assertEqual(rows[p['id']]['action'],'find_independent_alternative_source')
        self.assertEqual(rows[other['id']]['previousReferenceUrls'],[])
        self.assertEqual(rows[other['id']]['action'],'find_exact_product_source')
        for row in rows.values():
            self.assertFalse(row['collectionAuthorized'])
            self.assertFalse(row['publicationAllowed'])

    def test_reuses_legacy_official_listing_reference_without_authorizing_collection(self):
        p={**P,'category':'toner','listingUrl':'https://retailer.example/product/42'}
        other={**p,'id':'listed:unrelated'}
        category_page='https://example.com/category/81/'
        prior={'records':{p['id']:{'id':p['id'],'officialListingEvidence':category_page,
               'status':'official_listing_title_volume_matched','rightsConfirmed':False}}}
        rows={r['id']:r for r in source_research_queue([p,other],{}, {},set(),{},prior)['rows']}
        self.assertEqual(rows[p['id']]['previousReferenceUrls'],[category_page])
        self.assertEqual(rows[p['id']]['referenceCandidates'],[])
        self.assertEqual(rows[p['id']]['action'],'find_independent_alternative_source')
        self.assertEqual(rows[other['id']]['previousReferenceUrls'],[])
        for row in rows.values():
            self.assertFalse(row['collectionAuthorized'])
            self.assertFalse(row['publicationAllowed'])

    def test_preserves_restrictions_existing_images_and_batch_limit(self):
        p={**P,'category':'serum','listingUrl':U}
        other={**p,'id':'listed:2','category':'sunscreen'}
        policy={P['brand']:{'collectionAccessDenied':True}}
        q=source_research_queue([other,p],{},policy,set(),{}, {},limit=1)
        self.assertEqual(q['total'],2)
        self.assertEqual(q['rows'][0]['id'],p['id'])
        self.assertEqual(q['rows'][0]['action'],'find_independent_alternative_source')
        self.assertFalse(q['rows'][0]['publicationAllowed'])
        self.assertEqual(source_research_queue([p],{p['id']:I},policy,set(),{}, {})['total'],0)
        self.assertEqual(source_research_queue([p],{},policy,{p['id']},{}, {})['total'],0)


class ExistingSourceFallbackTests(unittest.TestCase):
    def test_existing_approved_listing_not_masked_by_unapproved_official_url(self):
        p={**P,'officialUrl':'https://unknown.example/item/113','listingUrl':U}
        policy={P['brand']:{'page_hosts':['rataplan.co.kr']}}
        self.assertEqual(collection_source(p,policy),U)
        self.assertIsNone(collection_source(p,{}))
        policy[P['brand']]['collectionAccessDenied']=True
        self.assertIsNone(collection_source(p,policy))
    def test_explicit_override_is_authoritative(self):
        p={**P,'listingUrl':U}
        policy={P['brand']:{'page_hosts':['rataplan.co.kr'],'product_urls':{P['id']:'https://unknown.example/item/113'}}}
        self.assertIsNone(collection_source(p,policy))
    def test_official_source_remains_preferred(self):
        p={**P,'officialUrl':U,'listingUrl':U.replace('113','114')}
        self.assertEqual(collection_source(p,{P['brand']:{'page_hosts':['rataplan.co.kr']}}),U)


class HoldRecoveryTests(unittest.TestCase):
    def test_revision_seven_cdn_recovery_with_scoped_policy_only(self):
        row={'reason':'image_host_or_placeholder','attempts':2,'matcherRevision':7,'identity':{'brand':'린제이'},'diagnostic':{'observedImageHost':'cafe24img.poxo.com','observedImagePath':'/rimsworld/web/product/big/a.jpg'}}
        cfg={'page_hosts':['lindsayshop.com'],'image_path_prefixes':{'cafe24img.poxo.com':['/rimsworld/web/product/big/']}}
        self.assertTrue(can_revisit(row,{'린제이':cfg}))
        self.assertFalse(can_revisit(row,{}))
        self.assertTrue(can_revisit({**row,'matcherRevision':8},{'린제이':cfg}))
        self.assertFalse(can_revisit({**row,'matcherRevision':9},{'린제이':cfg}))
        self.assertFalse(can_revisit({**row,'matcherRevision':8,'reason':'robots_disallowed'},{'린제이':cfg}))
        self.assertFalse(can_revisit({**row,'matcherRevision':8},{'린제이':{**cfg,'collectionAccessDenied':True}}))
        self.assertFalse(can_revisit({**row,'attempts':5},{'린제이':cfg}))
        self.assertFalse(can_revisit({**row,'reason':'robots_disallowed'},{'린제이':cfg}))
        self.assertFalse(can_revisit({**row,'reason':'http_403'},{'린제이':cfg}))
        self.assertFalse(can_revisit(row,{'린제이':{**cfg,'collectionAccessDenied':True}}))
    def test_recovery_plan_preserves_all_holds_without_approval(self):
        reasons=['robots_disallowed','http_403','redirect_not_allowed','name_mismatch','volume_missing_or_mismatch','product_identity_or_image_ambiguous','image_host_or_placeholder','image_size_or_format','bundle_or_variant']
        state={str(i):{'status':'hold','reason':r,'attempts':2} for i,r in enumerate(reasons)}
        state['audit']={'status':'hold','auditOnly':True}
        state['candidate']={'status':'review_required'}
        plan=hold_recovery_plan(state)
        self.assertEqual(sum(x['count'] for x in plan),len(reasons))
        self.assertEqual({r['reason'] for x in plan for r in x['rows']},set(reasons))
        self.assertTrue(all(r['publicationAllowed'] is False for x in plan for r in x['rows']))
        self.assertEqual(next(x for x in plan if x['action']=='find_independently_permitted_exact_sku_source')['count'],3)


class ProductPriorityTests(unittest.TestCase):
    def test_core_categories_equal_and_sunscreen_last(self):
        core=[{'id':x,'category':x} for x in ('cleanser','toner','serum','moisturizer')]
        sun={'id':'sun','category':'sunscreen'}
        self.assertEqual([product_priority(p) for p in core],[0,0,0,0])
        self.assertEqual(prioritized_queue([sun,*core[:2]],core[2:],lambda p:False),core+[sun])
    def test_existing_sunscreen_repair_not_deferred(self):
        a={'id':'a','category':'sunscreen'}
        b={'id':'b','category':'toner'}
        self.assertEqual(prioritized_queue([a,b],[],lambda p:p['id']=='a'),[a,b])


class MerryplanetExactAliasTests(unittest.TestCase):
    def test_exact_official_sku_alias_only(self):
        u='https://merryplanet.co.kr/product/detail.html?product_no=50'
        p={'id':'listed:22a9bfd13edc7a9da63e2d16','brand':'메리플래닛','name':'메리플래닛 멜로우 LHA 토너','volume':'250ml','listingUrl':u}
        title='merryplanet 메리플래닛 멜로우 비건화장품 LHA 토너(250ml)'
        match(p,title)
        match(p,title.replace('250','200'))
        for bad in (title+' 증정',title.replace('토너','크림')):
            with self.assertRaises(Hold): match(p,bad)
        for other in ({**p,'id':'listed:other'},{**p,'listingUrl':u.replace('50','51')}):
            with self.assertRaises(Hold): match(other,title)
        self.assertEqual(candidate(p,html(name=title,image='https://merryplanet.co.kr/a.jpg',url=u),u)[1],title)
        row={'reason':'name_mismatch','attempts':1,'matcherRevision':9,'identity':p}
        self.assertTrue(can_revisit(row))
        self.assertFalse(can_revisit({**row,'matcherRevision':10}))
        self.assertFalse(can_revisit({**row,'attempts':5}))
        self.assertFalse(can_revisit({**row,'reason':'robots_disallowed'}))
        self.assertFalse(can_revisit(row,{'메리플래닛':{'collectionAccessDenied':True}}))

class ReviewedCatalogSourceReuseTests(unittest.TestCase):
    def test_only_exact_reviewed_domestic_source_on_existing_allowed_host(self):
        p={**P,'category':'serum','listingUrl':'https://retailer.example/item/1'}
        source={**p,'sourceMarket':'KR','officialUrl':U,'identityReference':U}
        policy={p['brand']:{'page_hosts':['rataplan.co.kr']}}
        result,ids=reuse_reviewed_catalog_sources([p],policy,{p['id']:source})
        self.assertEqual(ids,[p['id']])
        self.assertEqual(collection_source(p,result),U)
        self.assertIsNone(collection_source(p,policy))
        self.assertNotIn('product_urls',policy[p['brand']])
        for bad in ({'brand':'other'},{'category':'toner'},{'sourceMarket':'US'},{'listingUrl':'https://retailer.example/item/2'},{'identityReference':None},{'formulaLookupId':'lookup:other'},{'officialUrl':'https://unknown.example/product/113/'}):
            _,ids=reuse_reviewed_catalog_sources([p],policy,{p['id']:{**source,**bad}})
            self.assertEqual(ids,[])
        for p2,s2 in (({**p,'volume':None},{**source,'volume':None}),({**p,'volume':None},source),(p,{**source,'volume':'100ml'})):
            result,ids=reuse_reviewed_catalog_sources([p2],policy,{p['id']:s2})
            self.assertEqual(ids,[p['id']])
            self.assertEqual(collection_source(p2,result),U)
        for cfg in ({},{'page_hosts':['rataplan.co.kr'],'collectionAccessDenied':True}):
            _,ids=reuse_reviewed_catalog_sources([p],{p['brand']:cfg},{p['id']:source})
            self.assertEqual(ids,[])

    def test_reviewed_title_source_only_exact_identity_capacity_optional(self):
        p={**P,'name':'라타플랑 미나리 진정 세럼, 50ml, 1개','volume':None,'listingUrl':'https://retailer.example/item/1'}
        url='https://rataplan.co.kr/ko/products/minari-serum-50ml'
        cfg={'page_hosts':['rataplan.co.kr'],'product_urls':{p['id']:url},'reviewed_title_sources':{p['id']:{'identity':checkpoint_identity(p),'page':url,'officialTitle':'미나리 진정 세럼 50ml','sourceMarket':'KR'}}}
        policy={p['brand']:cfg}
        self.assertEqual(collection_source(p,policy),url)
        self.assertEqual(reviewed_title_source_product(p,cfg,url)['volume'],'50ml')
        self.assertIsNone(p['volume'])
        b=io.BytesIO(); Image.new('RGB',(200,200)).save(b,'PNG')
        class Mock:
            def __init__(self,title): self.title=title
            def get(self,u,hosts,limit):
                if u==url: return html(name=self.title,url=url).encode(),'text/html',u
                return b.getvalue(),'image/png',u
        v=collect(p,policy,Mock('미나리 진정 세럼 50ml'),set(),set())
        self.assertEqual(v['name'],p['name']); self.assertIsNone(v['volume'])
        self.assertEqual(v['status'],'review_required'); self.assertFalse(v['rightsConfirmed']); self.assertFalse(v['visualProductVerified'])
        for title in ('미나리 진정 세럼 100ml','미나리 진정 세럼'):
            self.assertEqual(collect(p,policy,Mock(title),set(),set())['status'],'review_required')
        for title in ('미나리 진정 토너 50ml','미나리 진정 세럼 50ml 증정'):
            with self.assertRaises(Hold): collect(p,policy,Mock(title),set(),set())
        for bad in ({**p,'name':p['name']+' 리뉴얼'},{**p,'listingUrl':'https://retailer.example/item/2'},{**p,'volume':'100ml'}):
            self.assertIsNone(collection_source(bad,policy))
        self.assertIsNone(collection_source(p,{p['brand']:{**cfg,'collectionAccessDenied':True}}))


class CollectionQueueDiagnosticsTests(unittest.TestCase):
    def test_exclusive_queue_reasons_preserve_existing_and_access_guards(self):
        p={**P,'listingUrl':U}
        policy={p['brand']:{'page_hosts':['rataplan.co.kr']}}
        self.assertIsNone(collection_skip_reason(p,{},policy,now=100))
        self.assertEqual(collection_skip_reason(p,{}, {},now=100),'source_not_registered')
        self.assertEqual(collection_skip_reason(p,{},policy,True,False,100),'existing_photo_preserved')
        self.assertIsNone(collection_skip_reason(p,{},policy,True,True,100))
        self.assertEqual(collection_skip_reason(p,{'status':'review_required'},policy,now=100),'pending_candidate_review')
        for flag in ('takedownRequested','reuseProhibited'):
            self.assertEqual(collection_skip_reason(p,{flag:True},policy,now=100),'explicit_restriction')
        denied={'status':'hold','reason':'http_403','attempts':1,'identity':checkpoint_identity(p),'attemptedSource':U}
        self.assertEqual(collection_skip_reason(p,denied,policy,now=100),'terminal_hold:http_403')
        self.assertEqual(collection_skip_reason(p,{**denied,'attempts':5},policy,now=100),'retry_budget_exhausted')
        self.assertEqual(collection_skip_reason(p,{'status':'retry','attempts':1,'nextRetry':101},policy,now=100),'retry_backoff')
        self.assertIsNone(collection_skip_reason(p,{'status':'retry','attempts':1,'nextRetry':100},policy,now=100))
        self.assertIsNone(collection_skip_reason(p,{'status':'hold','auditOnly':True},policy,now=100))
