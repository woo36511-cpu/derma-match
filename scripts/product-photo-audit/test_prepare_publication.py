import unittest
from prepare_publication import prepare
from collect_photos import checkpoint_identity
class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.p={'id':'p','brand':'Brand','name':'Product','volume':'50ml','listingUrl':'https://example.com/product/1'}
        self.identity=checkpoint_identity(self.p)
        self.c={'status':'review_required','identity':self.identity,'image':'https://example.com/photo.jpg','sha256':'a'*64}
        self.a={**self.c,'status':'approved','reuseBasis':'license',**{x:True for x in ('rightsConfirmed','binaryHashVerified','productionBrowserVerified','variantVerified','singleProductVerified','advertisingTextFreeVerified')},**{x:'fixture evidence' for x in ('rightsEvidence','browserEvidence','visualEvidence','reviewedAt','advertisingTextEvidence')}}
    def check(self,p=None,c=None,a=None,photos=None):
        return prepare([p or self.p],photos or {},{'p':c or self.c},{'p':a or self.a})
    def test_review_only_never_publishes(self):
        m,r=prepare([self.p],{}, {'p':self.c},{})
        self.assertEqual(m,{})
        self.assertEqual(r['readyCount'],0)
    def test_all_gates_and_exact_identity(self):
        m,r=self.check()
        self.assertEqual(m,{'p':self.c['image']})
        self.assertEqual(r['readyCount'],1)
        self.assertFalse(r['publicationPerformed'])
        for field in ('binaryHashVerified','variantVerified','singleProductVerified','visualEvidence'):
            self.assertEqual(self.check(a={**self.a,field:False})[1]['readyCount'],0)
        self.assertEqual(self.check(p={**self.p,'volume':'100ml'})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**self.a,'sha256':'b'*64})[1]['readyCount'],0)
    def test_existing_and_duplicate_preserved(self):
        self.assertEqual(self.check(photos={'p':'https://example.com/old.jpg'})[0],{'p':'https://example.com/old.jpg'})
        self.assertEqual(self.check(p={**self.p,'image':'https://example.com/old.jpg'})[1]['readyCount'],0)
        self.assertEqual(self.check(photos={'other':self.c['image']})[1]['readyCount'],0)
    def test_pending_volume_never_blocks_otherwise_verified_photo(self):
        self.assertEqual(self.check(c={**self.c,'volumeEvidencePending':True})[1]['readyCount'],1)
        self.assertEqual(self.check(c={**self.c,'volumeEvidencePending':True},a={**self.a,'volumeEvidence':'fixture'})[1]['readyCount'],1)

    def test_no_separate_permission_flag_for_unrestricted_visual_match(self):
        a={**self.a,'status':'visual_verified','rightsConfirmed':False,'reuseBasis':'documented_fair_use'}
        self.assertEqual(self.check(a=a)[1]['readyCount'],1)
        self.assertEqual(self.check(a={**a,'rightsEvidence':None})[1]['reuseUnconfirmedReady'],['p'])
        self.assertEqual(self.check(a={**a,'productionBrowserVerified':False})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'rightsStatus':'prior_permission_needed'})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'takedownRequested':True})[1]['readyCount'],0)
        self.assertEqual(prepare([self.p],{}, {'p':self.c},{'p':a},{'Brand':{'rightsStatus':'explicit_unauthorized_reproduction'}})[1]['readyCount'],0)
    def test_replace_only_confirmed_broken_exact_current_sources(self):
        p={**self.p,'image':'https://example.com/old.jpg'}
        c={**self.c,'photoHealth':{'status':'broken','sources':[p['image']]}}
        self.assertEqual(self.check(p=p,c=c)[0],{'p':self.c['image']})
        c['photoHealth']['sources']=['https://example.com/different.jpg']
        self.assertEqual(self.check(p=p,c=c)[1]['readyCount'],0)

    def test_every_unreviewed_candidate_is_diagnosed_not_approved(self):
        m,r=prepare([self.p],{}, {'p':self.c},{})
        self.assertEqual(m,{})
        self.assertEqual(r['readyCount'],0)
        self.assertIn('approval_evidence_missing',r['holds']['p'])
        self.assertNotIn('reuse_basis_unverified',r['holds']['p'])
        self.assertIn('browser_unverified',r['holds']['p'])
        self.assertNotIn('identity_changed',r['holds']['p'])

    def test_marketing_and_composition_are_not_gates_when_identifiable(self):
        for a in ({**self.a,'advertisingTextFreeVerified':False},{**self.a,'advertisingTextFreeVerified':None},
                  {**self.a,'singleProductVerified':False,'productIdentifiable':True}):
            self.assertEqual(self.check(a=a)[1]['readyCount'],1)
        for a in ({**self.a,'visualEvidence':None},{**self.a,'productIdentifiable':False},
                  {**self.a,'singleProductVerified':False}):
            self.assertEqual(self.check(a=a)[1]['readyCount'],0)

    def test_reuse_decoded_bytes_and_preview_browser(self):
        a={**self.a,'binaryHashVerified':False,'productionBrowserVerified':False,'previewBrowserVerified':True,'advertisingTextEvidence':None}
        c={**self.c,'decodedFormat':'PNG'}
        self.assertEqual(self.check(a=a,c=c)[1]['readyCount'],1)
        self.assertEqual(self.check(a=a,c={**c,'decodedFormat':None})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'previewBrowserVerified':False},c=c)[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'reuseBasis':None},c=c)[1]['readyCount'],1)
        self.assertEqual(self.check(a={**a,'reuseBasis':None},c=c)[1]['reuseUnconfirmedReady'],['p'])

    def test_browser_receipt_only_for_exact_candidate(self):
        a={**self.a,'productionBrowserVerified':False,'previewBrowserVerified':False,'browserEvidence':None}
        receipt={'status':'verified','image':self.c['image'],'sha256':self.c['sha256'],'checkedAt':'2026-12-06','width':800,'height':800}
        self.assertEqual(self.check(a=a,c={**self.c,'browserVerification':receipt})[1]['readyCount'],1)
        for bad in ({'sha256':'b'*64},{'image':'https://example.com/other.png'},{'status':'failed'},{'width':0}):
            self.assertEqual(self.check(a=a,c={**self.c,'browserVerification':{**receipt,**bad}})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'reuseProhibited':True},c={**self.c,'browserVerification':receipt})[1]['readyCount'],0)

    def test_visual_defect_replacement_still_requires_approved_new_photo(self):
        old='https://example.com/logo.jpg'
        p={**self.p,'image':old}
        c={**self.c,'photoVisualDefect':{'status':'verified_unsuitable','sources':[old],'checks':[{'source':old,'reason':'brand_logo_not_product','visualEvidence':'fixture logo','reviewedAt':'2026-12-07'}]}}
        self.assertEqual(self.check(p=p,c=c)[0],{'p':self.c['image']})
        self.assertEqual(self.check(p=p,c=c,a={**self.a,'singleProductVerified':False})[1]['readyCount'],0)
        self.assertEqual(self.check(p=p,c=c,a={**self.a,'reuseProhibited':True})[1]['readyCount'],0)
        self.assertEqual(self.check(p=p,c=c,photos={'p':'https://example.com/changed.jpg'})[1]['readyCount'],0)

    def test_direct_image_review_needs_no_duplicate_hash_or_browser_record(self):
        c={**self.c,'sha256':None,'volumeEvidencePending':True}
        a={**self.a,'sha256':None,'directImageReviewed':True,'binaryHashVerified':False,'productionBrowserVerified':False,'browserEvidence':None}
        self.assertEqual(self.check(c=c,a=a)[1]['readyCount'],1)
        for field in ('directImageReviewed','singleProductVerified','variantVerified','visualEvidence'):
            self.assertEqual(self.check(c=c,a={**a,field:False})[1]['readyCount'],0)
        self.assertEqual(self.check(c=c,a={**a,'image':'https://example.com/wrong.jpg'})[1]['readyCount'],0)
        self.assertEqual(self.check(c=self.c,a={**a,'sha256':'b'*64})[1]['readyCount'],0)
        self.assertEqual(self.check(c=c,a={**a,'reuseProhibited':True})[1]['readyCount'],0)

    def test_independent_source_is_exact_registered_and_not_rehosted(self):
        p={**self.p,'officialUrl':'https://example.com/product/1'}
        i=checkpoint_identity(p)
        page='https://independent.example/product/1'
        image='https://independent.example/own-photo.jpg'
        c={**self.c,'identity':i,'page':page,'image':image}
        a={**self.a,'identity':i,'sourcePage':page,'image':image,'independentImageEvidence':'fixture independently photographed and licensed'}
        cfg={'rightsStatus':'prior_permission_needed','page_hosts':['example.com'],'image_hosts':['cdn.example.com']}
        record={'identity':i,'accessAllowed':True,'sourceType':'retailer','gtin':'4006381333931','page':page,'image_urls':[image],'accessEvidence':'https://independent.example/terms','identityEvidence':page,'checkedAt':'2026-12-10'}
        policy={'Brand':cfg,'__retailer_products__':{'p':record}}
        def ready(a=a,c=c,policy=policy):
            return prepare([p],{}, {'p':c},{'p':a},policy)[1]['readyCount']
        self.assertEqual(ready(),1)
        self.assertEqual(ready(a={**a,'independentImageEvidence':None}),1)
        self.assertEqual(ready(policy={**policy,'__retailer_products__':{'p':{k:v for k,v in record.items() if k!='gtin'}}}),1)
        for bad in ({'rightsEvidence':None},{'reuseBasis':None},{'reuseProhibited':True},{'takedownRequested':True},{'sourcePage':'https://independent.example/product/2'}):
            self.assertEqual(ready(a={**a,**bad}),0)
        self.assertEqual(ready(policy={'Brand':cfg}),0)
        self.assertEqual(ready(c={**c,'rightsStatus':'prior_permission_needed'}),0)
        self.assertEqual(ready(policy={**policy,'Brand':{**cfg,'image_hosts':['independent.example']}}),0)
        self.assertEqual(ready(policy={**policy,'Brand':{**cfg,'takedownRequested':True}}),0)
        self.assertEqual(ready(policy={**policy,'__retailer_products__':{'p':{**record,'image_urls':['https://independent.example/other.jpg']}}}),0)

    def test_explicit_same_product_size_variant_can_reuse_reviewed_published_photo(self):
        p={**self.p,'category':'serum','name':'Product 50ml'}
        source={**p,'id':'source','name':'Product 100ml','volume':'100ml','listingUrl':'https://example.com/product/2','image':self.c['image']}
        c={**self.c,'identity':checkpoint_identity(p)}
        original={**self.a,'identity':checkpoint_identity(source)}
        a={**self.a,'identity':checkpoint_identity(p),'directImageReviewed':True,'sharedThumbnail':{'sourceId':'source','sourceIdentity':checkpoint_identity(source),'sameProductConfirmed':True,'visualEvidence':'same exact named product and representative pack despite size option'}}
        def check(a=a,source=source,sa=original,policy=None,extra=None):
            return prepare([p,source]+(extra or []),{}, {'p':c},{'p':a,'source':sa},policy or {})[1]
        self.assertIn('p',check()['ready'])
        self.assertNotIn('p',check(a={**a,'sharedThumbnail':None})['ready'])
        self.assertNotIn('p',check(source={**source,'name':'Different serum'})['ready'])
        self.assertNotIn('p',check(sa={**original,'reuseProhibited':True})['ready'])
        self.assertNotIn('p',check(policy={'Brand':{'rightsStatus':'prior_permission_needed'}})['ready'])
        self.assertNotIn('p',check(extra=[{**source,'id':'unrelated','name':'Unrelated product'}])['ready'])

    def test_two_user_checks_reported_separately_from_source_blocks(self):
        _, report=self.check(a={**self.a,'rightsConfirmed':False,'reuseBasis':None,'rightsEvidence':None})
        self.assertEqual(report['twoCheckPassCount'],1)
        self.assertEqual(report['readyCount'],1)
        self.assertTrue(all(report['twoChecks']['p']['checks'].values()))
        _, report=self.check(a={**self.a,'reuseProhibited':True})
        self.assertTrue(report['twoChecks']['p']['technicalPass'])
        self.assertEqual(report['readyCount'],0)
        self.assertIn('source_reuse_restricted',report['twoChecks']['p']['otherBlocks'])
        _, report=self.check(a={**self.a,'advertisingTextFreeVerified':False})
        self.assertTrue(report['twoChecks']['p']['technicalPass'])
        _, report=self.check(a={**self.a,'productionBrowserVerified':False})
        self.assertFalse(report['twoChecks']['p']['checks']['identifiable'])

    def test_direct_external_catalog_review_without_permission_or_second_source_record(self):
        page='https://catalog.example/product/1'
        image='https://cdn.catalog.example/photo.jpg'
        c={**self.c,'page':page,'image':image,'sha256':None}
        a={**self.a,'status':'visual_verified','sourcePage':page,'sourceName':'Catalog',
           'image':image,'sha256':None,'directImageReviewed':True,'rightsConfirmed':False,
           'reuseBasis':None,'rightsEvidence':None,'binaryHashVerified':False,
           'productionBrowserVerified':False,'browserEvidence':None}
        cfg={'rightsStatus':'prior_permission_needed','page_hosts':['example.com']}
        def report(a=a,c=c,cfg=cfg,policy=None,known=None):
            return prepare([self.p],{}, {'p':c},{'p':a},policy or {'Brand':cfg},known_assets=known)[1]
        r=report()
        self.assertEqual(r['ready'],['p'])
        self.assertEqual(r['reuseUnconfirmedReady'],['p'])
        self.assertEqual(r['sourceRightsDisposition']['p'],'direct_external_source_reuse_unconfirmed')
        for bad in ({'reuseProhibited':True},{'takedownRequested':True},{'directImageReviewed':False},
                    {'sourcePage':'https://catalog.example/product/2'},
                    {'sourceName':None},{'productIdentifiable':False}):
            self.assertEqual(report(a={**a,**bad})['readyCount'],0)
        self.assertEqual(report(cfg={**cfg,'image_hosts':['cdn.catalog.example']})['readyCount'],0)
        self.assertEqual(report(cfg={'rightsStatus':'prior_permission_needed'})['readyCount'],0)
        self.assertEqual(report(known={('url','cdn.catalog.example','/photo.jpg')})['readyCount'],0)
        policy={'Brand':cfg,'__retailer_products__':{'p':{'page':page,'image_urls':[image],'reuseProhibited':True}}}
        self.assertEqual(report(policy=policy)['readyCount'],0)

    def test_prior_aesthetic_only_review_reused_but_not_scope_or_identity_rejection(self):
        a={**self.a,'status':'visual_rejected','reviewDisposition':'alternate_photo','directImageReviewed':True,
           'advertisingTextFreeVerified':False}
        self.assertEqual(self.check(a=a)[1]['readyCount'],1)
        self.assertEqual(self.check(a={**a,'reviewDisposition':'catalog_scope_review'})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'variantVerified':False})[1]['readyCount'],0)
        self.assertEqual(self.check(a={**a,'productIdentifiable':False})[1]['readyCount'],0)
