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
    def test_wrong_source_and_missing_reuse_basis(self):
        for a in ({**self.a,'sourcePage':'https://example.com/product/2'},{**self.a,'reuseBasis':None},{**self.a,'productionBrowserVerified':False}):
            self.assertNotIn('p',self.run_stage({'p':a})[0])
    def test_prior_ledger_does_not_autoapprove(self):
        old={**self.p,'page':self.c['page'],'image':self.c['image'],'sha256':self.c['sha256'],'binaryHashVerified':True,'visualEvidence':'fixture'}
        p,s,r=self.run_stage({}, {'records':{'p':old}}, {})
        self.assertNotIn('p',p)
        self.assertEqual(r['unreviewedCandidates'],1)

    def test_all_candidate_review_tasks_and_source_gate_preserved(self):
        p,s,r=self.run_stage({})
        self.assertNotIn('p',p)
        self.assertEqual(len(r['reviewQueue']),1)
        self.assertIn('verify_source_and_document_lawful_reuse_basis',r['reviewQueue'][0]['tasks'])
        self.assertIn('verify_actual_browser_loading',r['reviewQueue'][0]['tasks'])
        self.assertFalse(r['reviewQueue'][0]['publicationAllowed'])
        p,s,r=self.run_stage({'p':{**self.a,'sourcePage':'https://example.com/product/2'}})
        self.assertIn('source_page_mismatch',r['holds']['p'])
        self.assertNotIn('p',p)
        p,s,r=self.run_stage({'p':self.a})
        self.assertEqual(r['readyCount'],1)
        self.assertEqual(r['reviewQueue'],[])
    def test_restricted_source_requires_alternative_not_autoapproval(self):
        p,s,r=stage([self.p],{}, {},{'p':self.c},{},{'p':self.a},{'B':{'rightsStatus':'prior_permission_needed'}},{})
        self.assertNotIn('p',p)
        self.assertIn('find_permitted_alternative_or_obtain_specific_permission',r['reviewQueue'][0]['tasks'])

    def test_missing_terms_keeps_exact_verified_facts_without_publication(self):
        a={**self.a,'sourceTermsEvidence':None,'productionBrowserVerified':False}
        p,s,r=self.run_stage({'p':a})
        self.assertNotIn('p',p)
        self.assertNotIn('p',s)
        self.assertEqual(r['readyCount'],0)
        self.assertIn('source_terms_unverified',r['holds']['p'])
        self.assertIn('reuse_basis_unverified',r['holds']['p'])
        tasks=r['reviewQueue'][0]['tasks']
        self.assertIn('verify_source_and_document_lawful_reuse_basis',tasks)
        self.assertIn('verify_actual_browser_loading',tasks)
        self.assertNotIn('visually_check_exact_product_packaging_and_volume',tasks)
        self.assertNotIn('reconcile_verified_binary_and_image_identity',tasks)
        p,s,r=self.run_stage({'p':{**a,'sha256':'b'*64}})
        self.assertNotIn('p',p)
        self.assertIn('visually_check_exact_product_packaging_and_volume',r['reviewQueue'][0]['tasks'])

    def test_advertising_text_review_is_separate_and_required(self):
        p,s,r=self.run_stage({'p':{**self.a,'advertisingTextFreeVerified':False}})
        self.assertNotIn('p',p)
        self.assertNotIn('p',s)
        self.assertIn('visually_check_no_added_advertising_text_or_find_replacement',r['reviewQueue'][0]['tasks'])
