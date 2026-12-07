import tempfile,unittest
from pathlib import Path
from audit_existing_photos import audit,repair_needed,sources_for
from collect_photos import Hold,Retry
class Mock:
    def __init__(self,reason): self.reason=reason
    def get(self,*args): raise self.reason
class ExistingPhotoTests(unittest.TestCase):
    def setUp(self):
        self.p={'id':'p','name':'Cream','brand':'B','volume':'50ml','image':'https://shop.example/a.jpg'}
        self.policy={'B':{'page_hosts':['shop.example']}}
    def run_audit(self,reason,policy=None,photos=None,bundled=None):
        state={}
        with tempfile.TemporaryDirectory() as root:
            n=audit([self.p],photos or {},bundled or {},policy if policy is not None else self.policy,Path(root),state,fetch=Mock(reason),now=100)
        self.assertEqual(n,1)
        return state['p']
    def test_404_requeues(self):
        v=self.run_audit(Hold('http_404'))
        self.assertTrue(repair_needed(self.p,{},{},v))
        self.assertFalse(repair_needed({**self.p,'image':'https://shop.example/b.jpg'},{},{},v))
    def test_access_failure_not_broken(self):
        for reason in ('http_403','robots_disallowed','redirect_requires_explicit_review'):
            self.assertFalse(repair_needed(self.p,{},{},self.run_audit(Hold(reason))))
        self.assertFalse(repair_needed(self.p,{},{},self.run_audit(Hold('http_404'),policy={})))
    def test_retry_after(self):
        v=self.run_audit(Retry('http_429',3600))
        self.assertEqual(v['photoHealth']['nextRetry'],3700)
        self.assertFalse(repair_needed(self.p,{},{},v))
    def test_all_fallbacks_must_fail(self):
        photos={'p':'https://other.example/b.jpg'}
        v=self.run_audit(Hold('http_404'),photos=photos)
        self.assertFalse(repair_needed(self.p,photos,{},v))
    def test_source_order(self):
        self.assertEqual(sources_for(self.p,{}, {self.p['image']:'/photos/a.jpg'}),['/photos/a.jpg',self.p['image']])

    def test_numeric_legacy_id_persistence_contract(self):
        p={**self.p,'id':123}
        state={}
        with tempfile.TemporaryDirectory() as root:
            audit([p],{}, {},self.policy,Path(root),state,fetch=Mock(Hold('http_404')),now=100)
        self.assertEqual(state['123']['identity']['id'],'123')
        self.assertTrue(repair_needed(p,{}, {},state['123']))
        for k,v in state.items():
            self.assertEqual(v['identity']['id'],k)
            self.assertIn(v['status'],('hold','retry','review_required'))

    def test_decodable_logo_can_be_replaced_only_with_exact_visual_evidence(self):
        from collect_photos import checkpoint_identity
        src=self.p['image']
        defect={'status':'verified_unsuitable','sources':[src],'checks':[{'source':src,'reason':'brand_logo_not_product','visualEvidence':'fixture: lettering only, no product','reviewedAt':'2026-12-07'}]}
        entry={'identity':checkpoint_identity(self.p),'photoHealth':{'status':'healthy','sources':[src]},'photoVisualDefect':defect}
        self.assertTrue(repair_needed(self.p,{},{},entry))
        self.assertFalse(repair_needed(self.p,{'p':'https://shop.example/new.jpg'},{},entry))
        self.assertFalse(repair_needed(self.p,{}, {src:'/photos/new.jpg'},entry))
        self.assertFalse(repair_needed({**self.p,'volume':'100ml'},{},{},entry))
        for changed in ({'checks':[]},{'checks':[{'source':src,'reason':'duplicate_url','visualEvidence':'same URL','reviewedAt':'2026-12-07'}]},{'checks':[{'source':src,'reason':'brand_logo_not_product'}]}):
            self.assertFalse(repair_needed(self.p,{},{},{**entry,'photoVisualDefect':{**defect,**changed}}))
