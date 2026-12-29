"""Allow a review-only checkpoint to follow unrelated append-only intake.

Do not relax the checkpoint/branch lease: the caller must verify ancestry,
changed paths, and use a normal fast-forward push from the new observed head.
"""
import copy
import json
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
    if any(k not in br or br[k] != v for k, v in ar.items()):
        return False
    added = set(br) - set(ar)
    if not added:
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
    print("Append-only unapproved intake verified; preserve new intake and checkpoint lease")
