import unittest
from stage_thumbnail_batch import stage
from collect_photos import checkpoint_identity
class StageTests(unittest.TestCase):
    def setUp(self):
        self.p={'id':'p','name':'Cream','brand':'B','volume':'50ml','listingUrl':'https://example.com/product/1'}
        self.c={'status':'review_required','identity':checkpoint_identity(self.p),'page':self.p['listingUrl'],'image':'https://example.com/p.jpg','sha256':'a'*64}
        self.a={**self.c,'status':'approved','sourceName':'B','sourcePage':self.c['page'],'sourceTermsEvidence':'fixture terms','reuseBasis':'license','rightsEvidence':'fixture license','productionBrowserVerified':True,'browserEvidence':'fixture browser','binaryHashVerified':True,'variantVerified':True,'singleProductVerified':True,'advertisingTextFreeVerified':True,'advertisingTextEvidence':'fixture: product label only','visualEvidence':'fixture packaging','reviewedAt':'2026-12-05'}
    def run_stage(self,approval,ledger=None,candidates=None):
        return stage([self.p],{'old':'https://old.example/a.jpg'},{},{'p':self.c} if candidates is None else candidates,ledger or {},approval,{}, {})
    def test_source_map_and_no_unreviewed_publish(self):
        p,s,r=self.run_stage({})
        self.assertNotIn('p',p)
        self.assertEqual(r['unreviewedCandidates'],1)
        p,s,r=self.run_stage({'p':self.a})
        self.assertEqual(p['p'],self.c['image'])
        self.assertEqual(s['p']['sourcePage'],self.c['page'])
        self.assertEqual(p['old'],'https://old.example/a.jpg')
        self.assertFalse(r['publicationPerformed'])
    def test_reviewed_search_source_survives_pinned_publication_handoff(self):
        page='https://independent.example/product/1'
        image='https://independent.example/p.jpg'
        c={**self.c,'page':page,'image':image}
        a={**self.a,'sourcePage':page,'image':image}
        policy={'B':{'page_hosts':['example.com'],'rightsStatus':'prior_permission_needed_for_this_source'}}
        e={'identity':checkpoint_identity(self.p),'page':page,'image_urls':[image],
           'sourceType':'retailer','accessAllowed':True,'publicationAllowed':False,
           'accessEvidence':'https://independent.example/terms','identityEvidence':page,
           'checkedAt':'2026-12-28'}
        rec={'id':'p','status':'collection_source_reviewed','page':page,'image':image,
             'directImageReviewed':True,'productIdentityMatched':True,'productIdentifiable':True,
             'publicationAllowed':False,'reviewedCollectionSource':e}
        def staged(approval,records,base=policy):
            return stage([self.p],{},{},{'p':c},{},approval,base,{},research={'records':records})
        self.assertEqual(staged({'p':a},[])[2]['sourceWarnings']['p'],'source_origin_unresolved')
        photos,sources,report=staged({'p':a},[rec])
        self.assertEqual(photos['p'],image)
        self.assertEqual(sources['p']['reuseBasis'],'license')
        self.assertEqual(report['sourceRightsDisposition']['p'],'independent_source_permitted')
        self.assertFalse(report['publicationPerformed'])
        self.assertNotIn('p',staged({},[rec])[0])
        self.assertEqual(staged({'p':a},[{**rec,'restriction':'explicit restriction'}])[2]['sourceWarnings']['p'],'source_origin_unresolved')
        self.assertEqual(staged({'p':a},[{**rec,'reviewedCollectionSource':{**e,'accessAllowed':False}}])[2]['sourceWarnings']['p'],'source_origin_unresolved')
        self.assertIn('p',staged({'p':a},[{**rec,'image':'https://independent.example/other.jpg'}])[2]['sourceWarnings'])
        restricted_policy={**policy,'__retailer_products__':{'p':{**e,'reuseProhibited':True}}}
        self.assertIn('source_reuse_restricted',staged({'p':a},[rec],restricted_policy)[2]['holds']['p'])

    def test_direct_original_link_without_store_page_is_enough(self):
        a={**self.a,'directImageReviewed':True}
        a.pop('sourcePage'); a.pop('sourceName')
        photos,sources,report=self.run_stage({'p':a},candidates={})
        self.assertEqual(photos['p'],a['image'])
        self.assertEqual(sources['p']['sourcePage'],a['image'])
        self.assertEqual(sources['p']['sourceName'],'example.com')
        self.assertFalse(report['publicationPerformed'])
        self.assertIn('p',self.run_stage({'p':a})[0])
        self.assertNotIn('p',self.run_stage({'p':{**a,'directImageReviewed':False}},candidates={})[0])
        self.assertIn('source_reuse_restricted',self.run_stage({'p':{**a,'reuseProhibited':True}},candidates={})[2]['holds']['p'])

    def test_research_direct_photo_review_flows_to_staging_without_collection(self):
        rec={'id':'p','identity':checkpoint_identity(self.p),'status':'direct_photo_reviewed',
             'image':'https://images.example.org/actual-photo.png','directImageReviewed':True,
             'productIdentityMatched':True,'productIdentifiable':True,'photoSuitabilityVerified':True,
             'visualEvidence':'fixture clean representative product photo rendered',
             'reviewedAt':'2026-12-28'}
        def staged(records,policy=None):
            return stage([self.p],{},{},{},{},{},policy or {},{},research={'records':records})
        photos,sources,report=staged([rec])
        self.assertEqual(photos['p'],rec['image'])
        self.assertEqual(sources['p']['sourcePage'],rec['image'])
        self.assertEqual(sources['p']['reuseBasis'],'unverified')
        self.assertFalse(report['publicationPerformed'])
        for field in ('directImageReviewed','productIdentityMatched','productIdentifiable','photoSuitabilityVerified'):
            self.assertNotIn('p',staged([{**rec,field:False}])[0])
        self.assertNotIn('p',staged([{**rec,'identity':{**rec['identity'],'name':'Different'}}])[0])
        self.assertNotIn('p',staged([{**rec,'status':'candidate_source_review'}])[0])
        self.assertIn('source_reuse_restricted',staged([rec,{**rec,'status':'explicit_source_restriction','image':rec['image']+'?new=1'}])[2]['holds']['p'])
        self.assertNotIn('p',staged([rec,{**rec,'status':'takedown','image':rec['image']+'?new=1'}])[0])
        self.assertIn('source_reuse_restricted',staged([rec],{'B':{'page_hosts':['images.example.org'],'rightsStatus':'prior_permission_needed_for_this_source'}})[2]['holds']['p'])

    def test_distinct_direct_photo_can_replace_held_source(self):
        old={**self.c,'rightsStatus':'prior_permission_needed_for_this_source'}
        rec={'id':'p','identity':checkpoint_identity(self.p),'status':'direct_photo_reviewed',
             'image':'https://images.example.org/distinct-photo.png','directImageReviewed':True,
             'productIdentityMatched':True,'productIdentifiable':True,'photoSuitabilityVerified':True,
             'differentPhotoVerified':True,'visualEvidence':'fixture distinct representative photo rendered',
             'reviewedAt':'2026-12-28'}
        def staged(r,c=old):
            return stage([self.p],{},{},{'p':c},{},{},{},{},research={'records':[r]})[0]
        self.assertEqual(staged(rec)['p'],rec['image'])
        self.assertIn('p',staged({**rec,'differentPhotoVerified':False}))
        self.assertNotIn('p',staged({**rec,'sha256':old['sha256']}))
        self.assertNotIn('p',staged(rec,{**old,'takedownRequested':True}))

    def test_source_binding_and_verified_bytes(self):
        self.assertNotIn('p',self.run_stage({'p':{**self.a,'sourcePage':'https://example.com/product/2'}})[0])
        self.assertIn('p',self.run_stage({'p':{**self.a,'productionBrowserVerified':False}})[0])
        self.assertNotIn('p',self.run_stage({'p':{**self.a,'productionBrowserVerified':False,'binaryHashVerified':False}})[0])
    def test_prior_ledger_does_not_autoapprove(self):
        old={**self.p,'page':self.c['page'],'image':self.c['image'],'sha256':self.c['sha256'],'binaryHashVerified':True,'visualEvidence':'fixture'}
        p,s,r=self.run_stage({}, {'records':{'p':old}}, {})
        self.assertNotIn('p',p)
        self.assertEqual(r['unreviewedCandidates'],1)

    def test_all_candidate_review_tasks_and_source_gate_preserved(self):
        p,s,r=self.run_stage({})
        self.assertNotIn('p',p)
        self.assertEqual(len(r['reviewQueue']),1)
        self.assertNotIn('verify_source_and_document_lawful_reuse_basis',r['reviewQueue'][0]['tasks'])
        self.assertIn('verify_actual_browser_loading',r['reviewQueue'][0]['tasks'])
        self.assertFalse(r['reviewQueue'][0]['publicationAllowed'])
        p,s,r=self.run_stage({'p':{**self.a,'sourcePage':'https://example.com/product/2'}})
        self.assertIn('source_page_mismatch',r['holds']['p'])
        self.assertNotIn('p',p)
        p,s,r=self.run_stage({'p':self.a})
        self.assertEqual(r['readyCount'],1)
        self.assertEqual(r['reviewQueue'],[])
    def test_source_terms_reported_without_claiming_a_licence(self):
        p,s,r=stage([self.p],{}, {},{'p':self.c},{},{'p':self.a},{'B':{'rightsStatus':'prior_permission_needed'}},{})
        self.assertEqual(p['p'],self.a['image'])
        self.assertEqual(s['p']['reuseBasis'],'unverified')
        self.assertEqual(r['sourceWarnings']['p'],'source_origin_unresolved')

    def test_no_duplicate_terms_document_when_reuse_basis_is_verified(self):
        a={**self.a,'sourceTermsEvidence':None,'productionBrowserVerified':False,'previewBrowserVerified':True}
        p,s,r=self.run_stage({'p':a})
        self.assertEqual(r['readyCount'],1)
        self.assertIn('p',p)
        p,s,r=self.run_stage({'p':{**a,'reuseBasis':None,'rightsEvidence':None}})
        self.assertIn('p',p)
        self.assertEqual(s['p']['reuseBasis'],'unverified')
        self.assertEqual(r['reuseUnconfirmedReady'],['p'])
        self.assertIn('source_reuse_restricted',self.run_stage({'p':{**a,'rightsStatus':'prior_permission_needed'}})[2]['holds']['p'])

    def test_exclude_models_and_advertising_even_when_identifiable(self):
        for flag in ({'advertisingTextFreeVerified':False},{'modelFreeVerified':False},
                     {'modelPresent':True},{'hasAdvertisingText':True},{'photoSuitabilityVerified':False},
                     {'advertisingTextFreeVerified':None}):
            p,s,r=self.run_stage({'p':{**self.a,**flag}})
            self.assertNotIn('p',p)
            self.assertNotIn('p',s)
            self.assertIn('clean_photo_unverified',r['holds']['p'])
        self.assertNotIn('p',self.run_stage({'p':{**self.a,'productIdentifiable':False}})[0])

    def test_direct_review_stages_without_duplicate_collector_record(self):
        a={**self.a,'directImageReviewed':True,'sha256':None,'binaryHashVerified':False,'productionBrowserVerified':False,'browserEvidence':None}
        p,s,r=self.run_stage({'p':a},candidates={})
        self.assertEqual(p['p'],a['image'])
        self.assertEqual(r['readyCount'],1)
        self.assertNotIn('p',self.run_stage({'p':{**a,'directImageReviewed':False}},candidates={})[0])
        self.assertIn('source_reuse_restricted',self.run_stage({'p':{**a,'reuseProhibited':True}},candidates={})[2]['holds']['p'])

    def test_direct_review_same_sku_alternate_not_displaced_by_collector(self):
        a={**self.a,'directImageReviewed':True,'image':'https://example.com/alternate.jpg',
           'sha256':None,'binaryHashVerified':False,'productionBrowserVerified':False,'browserEvidence':None}
        checkpoint={'p':dict(self.c)}
        p,s,r=self.run_stage({'p':a},candidates=checkpoint)
        self.assertEqual(p['p'],a['image'])
        self.assertEqual(s['p']['image'],a['image'])
        self.assertEqual(r['readyCount'],1)
        self.assertEqual(checkpoint['p'],self.c)
        self.assertNotIn('p',self.run_stage({'p':a},candidates={'p':{**self.c,'takedownRequested':True}})[0])
        for old in ({**self.c,'reuseProhibited':True},{**self.c,'rightsStatus':'prior_permission_needed'}):
            self.assertEqual(self.run_stage({'p':a},candidates={'p':old})[0]['p'],a['image'])
        self.assertEqual(self.run_stage({'p':a},candidates={'p':{**self.c,'page':'https://example.com/product/2'}})[0]['p'],a['image'])
        self.assertIn('source_reuse_restricted',self.run_stage({'p':{**a,'rightsStatus':'restricted_commercial_reuse'}})[2]['holds']['p'])
        self.assertNotIn('p',self.run_stage({'p':{**a,'advertisingTextFreeVerified':False}})[0])
        self.assertNotIn('p',self.run_stage({'p':{**a,'image':self.c['image'],'sha256':'b'*64}})[0])

    def test_independent_source_replaces_restricted_candidate_only_with_exact_evidence(self):
        page='https://independent.example/product/1'
        image='https://independent.example/own-photo.jpg'
        a={**self.a,'sourcePage':page,'image':image,'sha256':'b'*64,'directImageReviewed':True,'independentImageEvidence':'fixture independent photo with license'}
        old={**self.c,'rightsStatus':'prior_permission_needed'}
        record={'identity':checkpoint_identity(self.p),'accessAllowed':True,'sourceType':'retailer','gtin':'4006381333931','page':page,'image_urls':[image],'accessEvidence':'https://independent.example/terms','identityEvidence':page,'checkedAt':'2026-12-10'}
        policy={'B':{'rightsStatus':'prior_permission_needed','page_hosts':['example.com']},'__retailer_products__':{'p':record}}
        def ready(a=a,old=old,policy=policy):
            return stage([self.p],{}, {},{'p':old},{},{'p':a},policy,{})[2]['readyCount']
        self.assertEqual(ready(),1)
        self.assertEqual(ready(a={**a,'sha256':old['sha256']}),0)
        self.assertEqual(ready(a={**a,'independentImageEvidence':None}),1)
        self.assertEqual(ready(a={**a,'rightsStatus':'restricted_commercial_reuse'}),0)
        self.assertEqual(ready(a={**a,'advertisingTextFreeVerified':False}),0)
        self.assertEqual(ready(old={**old,'takedownRequested':True}),0)
        self.assertEqual(ready(policy={'B':policy['B']}),1)

    def test_triage_prioritizes_actual_direct_review_and_routes_dispositions(self):
        p,s,r=self.run_stage({})
        self.assertEqual(r['reviewTriage']['immediateReviewIds'],['p'])
        self.assertEqual(r['reviewQueue'][0]['lane'],'review_image_once')
        self.assertEqual(r['reviewTriage']['publishedCount'],0)
        rejected={**self.a,'status':'visual_rejected','directImageReviewed':True,'reviewDisposition':'catalog_scope_review'}
        p,s,r=self.run_stage({'p':rejected})
        self.assertNotIn('p',p)
        self.assertEqual(r['reviewTriage']['laneCounts'],{'catalog_scope_review':1})
        p,s,r=self.run_stage({'p':{**rejected,'reviewDisposition':'alternate_photo'}})
        self.assertIn('p',p)
        self.assertNotIn('p',r['holds'])
        p,s,r=stage([self.p],{}, {},{'p':self.c},{},{},{'B':{'rightsStatus':'prior_permission_needed'}},{})
        self.assertEqual(r['reviewQueue'][0]['lane'],'review_image_once')
        self.assertEqual(r['reviewTriage']['immediateReviewIds'],['p'])
        p,s,r=self.run_stage({'p':{**rejected,'image':'https://example.com/changed.jpg'}})
        self.assertNotEqual(r['reviewQueue'][0]['lane'],'catalog_scope_review')
        p,s,r=stage([],{}, {},{'p':self.c},{},{},{},{})
        self.assertEqual(r['reviewQueue'][0]['lane'],'reconcile_identity')

    def test_scope_specific_same_cdn_different_merchant_asset(self):
        p=self.p
        oldimage='https://shared.example/official-shop/front.jpg'
        old={**self.c,'image':oldimage,'rightsStatus':'prior_permission_needed'}
        page='https://retailer.example/product/1'
        image='https://shared.example/retailer-own/front.jpg'
        a={**self.a,'sourcePage':page,'image':image,'sha256':'b'*64,'directImageReviewed':True,
           'reuseBasis':None,'rightsEvidence':None,'independentImageEvidence':'fixture actual independently captured retail photo'}
        record={'identity':checkpoint_identity(p),'accessAllowed':True,'sourceType':'retailer',
                'page':page,'image_urls':[image],'accessEvidence':'https://retailer.example/terms','identityEvidence':page,
                'checkedAt':'2026-12-21','assetOrigin':'independent_capture','assetOriginEvidence':'fixture identified photographer/source capture'}
        cfg={'rightsStatus':'prior_permission_needed','page_hosts':['example.com'],
             'image_hosts':['shared.example'],'image_path_prefixes':{'shared.example':['/official-shop/']}}
        def evaluate(a=a,record=record,old=old):
            policy={'B':cfg,'__retailer_products__':{'p':record}}
            return stage([p],{}, {},{'p':old},{},{'p':a},policy,{})
        photos,sources,report=evaluate()
        self.assertEqual(photos['p'],image)
        self.assertEqual(sources['p']['reuseBasis'],'unverified')
        self.assertEqual(report['sourceRightsDisposition']['p'],'independent_source_reuse_unconfirmed')
        for relaxed in ({**record,'assetOriginEvidence':None},{**record,'assetOrigin':'unknown'}):
            moved,meta,diag=evaluate(record=relaxed)
            self.assertEqual(moved['p'],image)
            self.assertEqual(meta['p']['reuseBasis'],'unverified')
            self.assertEqual(diag['sourceRightsDisposition']['p'],'registered_source_reuse_unconfirmed')
        moved,meta,diag=evaluate(a={**a,'independentImageEvidence':None})
        self.assertEqual(moved['p'],image)
        self.assertEqual(diag['sourceRightsDisposition']['p'],'registered_source_reuse_unconfirmed')
        self.assertIn('source_reuse_restricted',evaluate(record={**record,'reuseProhibited':True})[2]['holds']['p'])
        self.assertIn('p',evaluate(record={**record,'assetOrigin':'copied'})[2]['sourceWarnings'])
        self.assertEqual(evaluate(a={**a,'independentImageEvidence':None,'sha256':None})[0]['p'],image)
        self.assertNotIn('p',evaluate(a={**a,'independentImageEvidence':None,'directImageReviewed':False})[0])
        self.assertNotIn('p',evaluate(a={**a,'sha256':old['sha256']})[0])
        # A new query cannot erase the known provenance of an asset.
        copied=oldimage+'?resize=200'
        self.assertIn('source_reuse_restricted',evaluate(a={**a,'image':copied},record={**record,'image_urls':[copied]})[2]['holds']['p'])

    def test_mall_scope_and_unresolved_distinguished(self):
        cfg={'rightsStatus':'prior_permission_needed','page_hosts':['example.com']}
        _,_,r=stage([self.p],{}, {},{'p':self.c},{},{'p':self.a},{'B':cfg},{})
        self.assertEqual(r['sourceRightsDisposition']['p'],'restricted_mall_source')
        other={**self.c,'page':'https://other.example/product/1','image':'https://other.example/front.jpg'}
        a={**self.a,'sourcePage':other['page'],'image':other['image']}
        _,_,r=stage([self.p],{}, {},{'p':other},{},{'p':a},{'B':cfg},{})
        self.assertEqual(r['sourceRightsDisposition']['p'],'source_origin_unresolved')
        self.assertEqual(r['readyCount'],1)

    def test_same_restricted_asset_across_source_ids(self):
        p2={**self.p,'id':'other','name':'Other cream','listingUrl':'https://othershop.example/2'}
        image='https://othershop.example/own.jpg'
        c={**self.c,'page':p2['listingUrl'],'image':image,'identity':checkpoint_identity(p2)}
        a={**self.a,'sourcePage':c['page'],'image':image,'identity':c['identity']}
        old={**self.c,'rightsStatus':'prior_permission_needed'}
        _,_,r=stage([self.p,p2],{}, {},{'p':old,'other':c},{},{'other':a},{},{})
        self.assertEqual(r['sourceRightsDisposition']['other'],'known_restricted_asset')
        self.assertEqual(r['readyCount'],0)

    def test_selected_retailer_restriction_never_ignored(self):
        p=self.p
        e={'identity':checkpoint_identity(p),'page':self.c['page'],'image_urls':[self.c['image']],
           'accessAllowed':False,'collectionAccessDenied':True,'sourceType':'retailer'}
        photos,_,r=stage([p],{}, {},{'p':self.c},{},{'p':self.a},{'__retailer_products__':{'p':e}},{})
        self.assertNotIn('p',photos)
        self.assertIn('source_reuse_restricted',r['holds']['p'])
        self.assertIn(r['sourceRightsDisposition']['p'],('known_restricted_asset','explicit_asset_restriction'))

    def test_reviewed_candidate_needs_no_separate_approval_or_ingredient_data(self):
        c={**self.c,'decodedFormat':'JPEG','productIdentityMatched':True,'productIdentifiable':True,
           'visualEvidence':'one labelled product','noAddedAdvertisingVerified':True,'noModelVerified':True}
        photos,sources,report=self.run_stage({},candidates={'p':c})
        self.assertEqual(photos['p'],c['image'])
        self.assertEqual(sources['p']['sourcePage'],c['page'])
        self.assertEqual(report['ready'],['p'])
        self.assertNotIn('sourceName',c)
        for k in ('productIdentityMatched','productIdentifiable','visualEvidence','noAddedAdvertisingVerified',
                  'noModelVerified','decodedFormat','sha256'):
            self.assertNotIn('p',self.run_stage({},candidates={'p':{**c,k:None}})[0])

    def test_direct_review_does_not_bypass_live_photo_takedown_conflict_or_overlay(self):
        rec={'id':'p','identity':self.c['identity'],'status':'direct_photo_reviewed','image':self.c['image'],
             'sourcePage':self.c['page'],'sourceName':'Example','visualEvidence':'label only',
             'directImageReviewed':True,'productIdentityMatched':True,'productIdentifiable':True,
             'photoSuitabilityVerified':True,'noModelVerified':True,'noAddedAdvertisingVerified':True}
        prior={**self.a,'status':'source_review_only','rightsStatus':'prior_permission_needed',
               'variantVerified':False,'singleProductVerified':False,'advertisingTextFreeVerified':False}
        def evaluate(review=rec, old=self.c, photos=None, entries=None):
            return stage([self.p],photos or {},{},{'p':old},{},{'p':prior},{},{},
                         research={'records':entries or [review]})
        m,s,r=evaluate()
        self.assertNotIn('p',m)
        self.assertNotIn('p',s)
        self.assertIn('source_reuse_restricted',r['holds']['p'])
        for bad in ({'noModelVerified':False},{'noAddedAdvertisingVerified':False},{'modelPresent':True},
                    {'advertisingTextFreeVerified':False},{'productIdentityMatched':False},
                    {'sha256':'b'*64},{'identity':{**self.c['identity'],'name':'Wrong'}}):
            self.assertNotIn('p',evaluate(review={**rec,**bad})[0])
        self.assertNotIn('p',evaluate(old={**self.c,'takedownRequested':True})[0])
        self.assertNotIn('p',evaluate(entries=[rec,{**rec,'status':'takedown','image':rec['image']+'?x=2'}])[0])
        overlay={'image':rec['image'],'status':'added_advertising_overlay'}
        self.assertNotIn('p',evaluate(old={**self.c,'visualReview':overlay})[0])
        live={'p':'https://example.com/current.jpg'}
        self.assertEqual(evaluate(photos=live)[0],live)

    def test_migrated_lookup_requires_unique_catalog_binding_and_exact_sku(self):
        alias='lookup:example:1'
        p={**self.p,'id':'listed:1234','officialUrl':'https://www.example.com/product/cream/1/',
           'photoLookupId':alias,'sourceMarket':'KR'}
        old={**checkpoint_identity(p),'id':alias,'listingUrl':None}
        rec={'id':alias,'identity':old,'status':'direct_photo_reviewed','image':self.c['image'],
             'sourcePage':p['officialUrl'],'sourceName':'Example','visualEvidence':'label only',
             'directImageReviewed':True,'productIdentityMatched':True,'productIdentifiable':True,
             'photoSuitabilityVerified':True}
        def evaluate(rows,review=rec):
            return stage(rows,{},{},{},{},{},{},{},research={'records':[review]})
        m,s,r=evaluate([p])
        self.assertEqual(m,{p['id']:rec['image']})
        self.assertEqual(r['reviewedIdentitySources'],{p['id']:alias})
        self.assertEqual(rec['identity'],old)
        for changed in ({'photoLookupId':None},{'volume':'10ml'},{'brand':'Other'},{'name':'Other'},
                        {'listingUrl':'https://example.com/product/2'},{'sourceMarket':'US'},
                        {'officialUrl':'https://example.com/product/1'}):
            self.assertEqual(evaluate([{**p,**changed}])[0],{})
        self.assertEqual(evaluate([p,{**p,'id':'listed:5678'}])[0],{})
        self.assertEqual(evaluate([p],{**rec,'sourcePage':'https://example.com/product/2'})[0],{})
        self.assertEqual(evaluate([p],{**rec,'identity':{**old,'id':'lookup:other:1'}})[0],{})
