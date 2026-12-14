"""Bounded public sample availability audit. No raw records persisted.
Provider permits internal analysis and attributed aggregate findings.
Not a Korean formula match, objective efficacy or recommendation evidence.
"""
import csv
import io
import json
import re
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

BASE = "https://huggingface.co/datasets/happyendpoint/sephora-us-product-reviews/resolve/main/"
SOURCE = "https://huggingface.co/datasets/happyendpoint/sephora-us-product-reviews"
MAX_BYTES = 3_000_000

def read_public_csv(filename):
    if filename not in {"products.csv", "reviews.csv"}:
        raise ValueError("unapproved input")
    req = urllib.request.Request(BASE + filename, headers={"User-Agent": "DearSince-research-sample/1.0"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if not response.geturl().startswith("https://"):
            raise ValueError("non-HTTPS redirect")
        content = response.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise ValueError("sample size exceeded")
    return csv.DictReader(io.StringIO(content.decode("utf-8-sig")))

def audit(products, reviews, now):
    required_products = {"productId", "categoryPaths"}
    required_reviews = {"productId", "review_id", "reviewed_variant_id", "author_id", "skin_type",
                        "submission_time", "is_incentivized", "is_verified_purchaser", "is_staff", "is_recommended", "locale"}
    if not required_products.issubset(products.fieldnames or []) or not required_reviews.issubset(reviews.fieldnames or []):
        raise ValueError("source schema changed")
    eligible_products = set()
    n_products = 0
    for p in products:
        n_products += 1
        cat = p["categoryPaths"].casefold()
        if ("skincare" in cat and re.search(r"cleanser|face wash|toner|serum|moisturiz", cat)
                and not re.search(r"cleansing balm|sunscreen|sun care|body care", cat)):
            eligible_products.add(p["productId"])
    counts = Counter()
    people = defaultdict(dict)
    seen = set()
    for r in reviews:
        counts["sample_reviews"] += 1
        if r["productId"] not in eligible_products:
            continue
        counts["target_category_reviews"] += 1
        skin = r["skin_type"].strip().casefold()
        if skin not in {"dry", "normal", "combination", "oily"}:
            counts["skin_unknown"] += 1
            continue
        incentive = r["is_incentivized"].strip().casefold()
        verified = r["is_verified_purchaser"].strip().casefold()
        if (incentive not in {"true", "false"} or verified not in {"true", "false"}
                or r["is_staff"].strip().casefold() != "false" or r["locale"] != "en_US"):
            counts["purchase_incentive_staff_or_market_unverified"] += 1
            continue
        review_type = ("incentivized" if incentive == "true" else
                       "verified_purchase" if verified == "true" else "unverified_purchase")
        try:
            date = datetime.fromisoformat(r["submission_time"].replace("Z", "+00:00"))
            if date.tzinfo is None or not now - timedelta(days=180) <= date <= now:
                raise ValueError()
        except (ValueError, TypeError):
            counts["outside_review_window"] += 1
            continue
        if not all(r[x].strip() for x in ("review_id", "author_id", "reviewed_variant_id")):
            counts["identity_missing"] += 1
            continue
        if r["review_id"] in seen:
            counts["duplicate_review"] += 1
            continue
        seen.add(r["review_id"])
        recommend = r["is_recommended"].casefold()
        if recommend not in {"true", "false"}:
            counts["recommendation_unknown"] += 1
            continue
        k = (r["productId"], r["reviewed_variant_id"], skin)
        previous = people[k].get(r["author_id"])
        if previous is None or date > previous[0]:
            people[k][r["author_id"]] = (date, recommend == "true", review_type)
        elif date == previous[0] and (recommend == "true", review_type) != previous[1:]:
            people[k][r["author_id"]] = (date, None, "conflicting")
    # Deduplicate across review types first; each author contributes only once
    # per product/variant/skin cohort. Separate strata, no pooled threshold.
    type_counts = Counter()
    type_cohorts = Counter()
    for group in people.values():
        local = Counter(x[2] for x in group.values() if x[2] != "conflicting")
        type_counts.update(local)
        type_cohorts.update(k for k, n in local.items() if n >= 20)
    # No names, IDs, text, individual attributes, or small-cell counts published.
    # Overall counts are research coverage only. Do not infer aspects from stars.
    return {"source": SOURCE, "attribution": "Happy Endpoint, Sephora US public sample",
            "products_received": n_products, "target_category_products": len(eligible_products),
            "sample_reviews_received": counts["sample_reviews"],
            "target_category_reviews": counts["target_category_reviews"],
            "research_cohorts_at_least_20": sum(type_cohorts.values()),
            "distinct_product_variant_skin_observations": sum(type_counts.values()),
            "observations_by_review_type": {k: type_counts[k] for k in ("verified_purchase", "unverified_purchase", "incentivized")},
            "cohorts_at_least_20_by_review_type": {k: type_cohorts[k] for k in ("verified_purchase", "unverified_purchase", "incentivized")},
            "domestic_formula_verified": False, "approval_effect": "none",
            "ranking_effect": "none", "raw_records_persisted": False}

if __name__ == "__main__":
    report = audit(read_public_csv("products.csv"), read_public_csv("reviews.csv"), datetime.now(timezone.utc))
    print(json.dumps(report, ensure_ascii=False, sort_keys=True))
