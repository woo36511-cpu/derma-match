import unittest
from verify_preview_browser import browser_queue

class PreviewQueueTests(unittest.TestCase):
    def test_only_otherwise_ready_exact_candidates_and_backoff(self):
        c={'image':'https://example.com/p.png','sha256':'a'*64}
        state={'ready':c,'restricted':c,'unreviewed':c,'retry':{**c,'browserVerification':{'image':c['image'],'expectedSha256':c['sha256'],'attempts':1,'nextRetry':200}},'max':{**c,'browserVerification':{'image':c['image'],'expectedSha256':c['sha256'],'attempts':5}}}
        report={'holds':{'ready':['browser_unverified'],'restricted':['browser_unverified','source_reuse_restricted'],'unreviewed':['approval_evidence_missing'],'retry':['browser_unverified'],'max':['browser_unverified']}}
        self.assertEqual([x[0] for x in browser_queue(report,state,100)],['ready'])
        self.assertEqual([x[0] for x in browser_queue(report,state,201)],['ready','retry'])
