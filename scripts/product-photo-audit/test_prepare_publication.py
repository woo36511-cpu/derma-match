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
    def test_pending_volume_needs_evidence(self):
        self.assertEqual(self.check(c={**self.c,'volumeEvidencePending':True})[1]['readyCount'],0)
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

    def test_added_advertising_text_or_missing_visual_evidence_blocks(self):
        for a in ({**self.a,'advertisingTextFreeVerified':False},{**self.a,'advertisingTextFreeVerified':None},{**self.a,'advertisingTextEvidence':' ','visualEvidence':None}):
            m,r=self.check(a=a)
            self.assertNotIn('p',m)
            self.assertIn('advertising_text_unverified_or_present',r['holds']['p'])
        self.assertEqual(self.check()[1]['readyCount'],1)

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
        for field in ('directImageReviewed','singleProductVerified','variantVerified','advertisingTextFreeVerified','visualEvidence'):
            self.assertEqual(self.check(c=c,a={**a,field:False})[1]['readyCount'],0)
        self.assertEqual(self.check(c=c,a={**a,'image':'https://example.com/wrong.jpg'})[1]['readyCount'],0)
        self.assertEqual(self.check(c=self.c,a={**a,'sha256':'b'*64})[1]['readyCount'],0)
        self.assertEqual(self.check(c=c,a={**a,'reuseProhibited':True})[1]['readyCount'],0)
