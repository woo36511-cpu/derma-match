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
