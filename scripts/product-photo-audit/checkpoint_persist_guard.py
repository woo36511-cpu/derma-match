"""Allow a review-only checkpoint to follow unrelated append-only intake.

Do not relax the checkpoint/branch lease: the caller must verify ancestry,
changed paths, and use a normal fast-forward push from the new observed head.
"""
import copy
import json
import re
from datetime import datetime
import sys

KEY = "searchRegistrationSourceIntake"


def intake_only_append(before, after):
    if not isinstance(before, dict) or not isinstance(after, dict):
        return False
    old, new = copy.deepcopy(before), copy.deepcopy(after)
    a, b = old.pop(KEY, None), new.pop(KEY, None)
    if old != new or not isinstance(a, dict) or not isinstance(b, dict):
        return False
    ar, br = a.pop("records", None), b.pop("records", None)
    a.pop("updatedAt", None)
    b.pop("updatedAt", None)
    if a != b or not isinstance(ar, dict) or not isinstance(br, dict):
        return False
    if any(k not in br for k in ar):
        return False
    changed = {k for k in ar if ar[k] != br[k]}
    added = set(br) - set(ar)
    if not added and not changed:
        return False
    for k in changed:
        previous, current = ar[k], br[k]
        if not isinstance(previous, dict) or not isinstance(current, dict):
            return False
        if previous.get("id") != k or current.get("id") != k:
            return False
        for record in (previous, current):
            if any(record.get(flag) is not False for flag in (
                "collectionAuthorized", "publicationAllowed", "directImageReviewed"
            )) or record.get("rightsConfirmed") is True:
                return False
        if previous.get("registrationStatus") != "search_pr_pending_ci":
            return False
        if current.get("registrationStatus") != "merged_main_pending_production":
            return False
        if any(field in previous for field in ("registrationVerifiedAt", "searchMergeCommit")):
            return False
        sha = current.get("searchMergeCommit")
        stamp = current.get("registrationVerifiedAt")
        if not isinstance(sha, str) or not re.fullmatch(r"[0-9a-f]{40}", sha):
            return False
        if not isinstance(stamp, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", stamp):
            return False
        try:
            datetime.strptime(stamp, "%Y-%m-%dT%H:%M:%SZ")
        except ValueError:
            return False
        expected = dict(previous, registrationStatus="merged_main_pending_production",
                        registrationVerifiedAt=stamp, searchMergeCommit=sha)
        if current != expected:
            return False
    for k in added:
        v = br[k]
        if not isinstance(v, dict) or v.get("id") != k:
            return False
        if any(v.get(flag) is not False for flag in (
            "collectionAuthorized", "publicationAllowed", "directImageReviewed"
        )):
            return False
        if v.get("rightsConfirmed") is True:
            return False
    return True


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as f:
        before = json.load(f)
    with open(sys.argv[2], encoding="utf-8") as f:
        after = json.load(f)
    if not intake_only_append(before, after):
        sys.exit("Checkpoint inputs changed: refuse stale persist")
    print("Unapproved intake append or registration-only progression verified; preserve intake and checkpoint lease")
