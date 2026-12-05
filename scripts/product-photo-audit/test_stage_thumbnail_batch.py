import unittest
from stage_thumbnail_batch import stage
from collect_photos import checkpoint_identity
class StageTests(unittest.TestCase):
    def setUp(self):
        self.p={'id':'p','name':'Cream','brand':'B','volume':'50ml','listingUrl':'https://example.com/product/1'}
        self.c={'status':'review_required','identity':checkpoint_identity(self.p),'page':self.p['listingUrl'],'image':'https://example.com/p.jpg','sha256':'a'*64}
        self.a={**self.c,'status':'approved','sourceName':'B','sourcePage':self.c['page'],'sourceTermsEvidence':'fixture terms','reuseBasis':'license','rightsEvidence':'fixture license','productionBrowserVerified':True,'browserEvidence':'fixture browser','binaryHashVerified':True,'variantVerified':True,'singleProductVerified':True,'visualEvidence':'fixture packaging','reviewedAt':'2026-12-05'}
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
