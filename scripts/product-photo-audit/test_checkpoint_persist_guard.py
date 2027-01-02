import copy
import unittest
from checkpoint_persist_guard import intake_only_append


class PersistGuardTests(unittest.TestCase):
    def setUp(self):
        self.old = {"records": {"old": {"status": "hold"}},
                    "searchRegistrationSourceIntake": {
                        "schemaVersion": 1, "updatedAt": "old",
                        "records": {"a": {"id": "a"}}}}
        self.new = copy.deepcopy(self.old)
        self.new["searchRegistrationSourceIntake"]["updatedAt"] = "new"
        self.new["searchRegistrationSourceIntake"]["records"]["b"] = {
            "id": "b", "collectionAuthorized": False,
            "publicationAllowed": False, "directImageReviewed": False}

    def test_append_only_review_reference(self):
        self.assertTrue(intake_only_append(self.old, self.new))

    def test_refuse_unrelated_ledger_changes(self):
        self.new["records"]["old"]["status"] = "review_required"
        self.assertFalse(intake_only_append(self.old, self.new))

    def test_refuse_modified_or_removed_existing_intake(self):
        records = self.new["searchRegistrationSourceIntake"]["records"]
        records["a"]["status"] = "changed"
        self.assertFalse(intake_only_append(self.old, self.new))
        del records["a"]
        self.assertFalse(intake_only_append(self.old, self.new))

    def test_refuse_new_authorization_or_wrong_id(self):
        record = self.new["searchRegistrationSourceIntake"]["records"]["b"]
        for flag in ("collectionAuthorized", "publicationAllowed",
                     "directImageReviewed", "rightsConfirmed"):
            record[flag] = True
            self.assertFalse(intake_only_append(self.old, self.new))
            record[flag] = False
        record["id"] = "different"
        self.assertFalse(intake_only_append(self.old, self.new))

    def test_refuse_nonappend(self):
        del self.new["searchRegistrationSourceIntake"]["records"]["b"]
        self.assertFalse(intake_only_append(self.old, self.new))

    def test_allow_registration_progression_with_unapproved_append(self):
        prior = self.old["searchRegistrationSourceIntake"]["records"]["a"]
        prior.update(collectionAuthorized=False, publicationAllowed=False,
                     directImageReviewed=False, registrationStatus="search_pr_pending_ci",
                     sourcePage="https://example.test/product")
        self.new["searchRegistrationSourceIntake"]["records"]["a"] = dict(
            prior, registrationStatus="merged_main_pending_production",
            registrationVerifiedAt="2026-12-30T00:54:06Z",
            searchMergeCommit="4b2ebace22571cda625b72479c8bae3bf720cb4e")
        self.assertTrue(intake_only_append(self.old, self.new))
        del self.new["searchRegistrationSourceIntake"]["records"]["b"]
        self.assertTrue(intake_only_append(self.old, self.new))
        current = self.new["searchRegistrationSourceIntake"]["records"]["a"]
        original = copy.deepcopy(current)
        for field, value in (
            ("sourcePage", "https://example.test/other"),
            ("collectionAuthorized", True),
            ("publicationAllowed", True),
            ("directImageReviewed", True),
            ("rightsConfirmed", True),
            ("registrationStatus", "production_verified"),
            ("searchMergeCommit", "not-a-sha"),
            ("registrationVerifiedAt", "2026-99-30T00:54:06Z"),
        ):
            current[field] = value
            self.assertFalse(intake_only_append(self.old, self.new), field)
            current.clear()
            current.update(original)
        prior["registrationVerifiedAt"] = "2026-12-29T00:00:00Z"
        self.assertFalse(intake_only_append(self.old, self.new))
