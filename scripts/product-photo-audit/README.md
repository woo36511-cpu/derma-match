# Product photo audit (pilot)
 
Independent read-only collection of representative product photo candidates. All collected records require visual packaging and image-use-rights review. Never automatically publish a candidate.
 
## Local run
Requires Python 3.11+ and Pillow. From repository root:
 
    python -m unittest discover -s scripts/product-photo-audit -p 'test_*.py' -v
    python scripts/product-photo-audit/collect_photos.py --repo . --out /tmp/dearsince-photo-staging --policy scripts/product-photo-audit/policy.seed.json --seed --limit 16
 
The 16 IDs from PR #465 are prioritized. The seed allowlist is provisional; verify brand/CDN rights and terms before live runs. Round Lab 250ml cleanser has a retailer listing, not an approved official product page, and Lanbelle external CDN hosts need verification. Nonmatching or inaccessible items are held rather than guessing. Retry state is written outside the repository after each attempt.
 
## Scope and guardrails
No edits to product records, recommendation eligibility, ingredients, existing workflows, production photo maps or deployment. The default raw retail file is only for the seed pilot. Full rollout requires a read-only export of the actual searchable index passed via --effective, including current photo sources and category filtering. Keep old IDs and existing photos. Check the browser fallback and actual image decoding before release. 
   
## Rollout gates (not enabled here)
1. Verify official page and CDN policies; pilot all 16 and record reasons for holds.
2. Add durable staging and single-run lock, honor Retry-After (currently exponential delay only), and ensure final redirect robots checks. Existing binary hashes are not yet indexed; current URL and candidate byte hash dedupe is implemented.
3. Test exact search/legacy IDs, recommendation exclusion, mobile browser display and old/new photo coverage. Ensure approved photos identify the same product and formulation; pack capacity is optional and may differ. Resolve duplicate shared-packaging cases with explicit same-product visual evidence.
4. Add independent hourly workflow after validation; use the existing daily publication gate for a reviewed, photo-only merge. Never trigger an extra production deploy.
 
No automatic schedule, photo-map writes, or production deploy are enabled by this pilot.


### Review-only retailer fallback (2026-12-05)
Official source remains preferred. An empty `__retailer_products__` registry deliberately enables no retailer. Each entry must be tied to the exact current checkpoint identity, reviewed permitted access evidence, exact detail URL, independent manufacturer GTIN evidence, verified exact image URLs, and a source type (authorized_distributor, retailer, affiliate_asset). Live structured Product must match the registered URL, brand and product name; any explicitly registered conflicting GTIN remains blocking. Missing or differing package capacity is not a photo eligibility condition. Unclear mixed-product bundles, redirects and unknown image URLs fail closed. Robots, retry limits, decoding, hashes and review-only status remain mandatory. Do not add arbitrary marketplace host allowlists. Affiliate APIs require a separate approved adapter and credentials; no credentials are included here. No publication approval is granted.

Access review: Olive Young terms (https://www.oliveyoung.co.kr/store/company/terms.do, v4.1 effective 2026-08-20) restrict unauthorized reuse/replication and use outside purpose; no automatic collection permission confirmed. Legacy NAVER shopping search API ended 2026-07-31 (https://developers.naver.com/notice/article/32564); new API terms/permission must be checked. Coupang Partners API access and current permitted image use must be verified separately. No retailer network candidate is claimed by this change.

Source restrictions are evaluated against the current page and image asset. Restricted originals remain blocked even on another URL/CDN, using exact path/URL and known SHA-256 evidence. An independently registered source with verified independent capture can be considered for technical review; keep unknown reuse status unverified and any known restriction blocking. A source-only re-evaluation never manufactures a visual approval or runs a production deployment.
