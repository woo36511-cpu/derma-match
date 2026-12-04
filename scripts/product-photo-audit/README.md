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
3. Test exact search/legacy IDs, recommendation exclusion, mobile browser display and old/new photo coverage. Ensure approved photos match size and packaging; resolve duplicate shared-packaging cases manually.
4. Add independent hourly workflow after validation; use the existing daily publication gate for a reviewed, photo-only merge. Never trigger an extra production deploy.
 
No automatic schedule, photo-map writes, or production deploy are enabled by this pilot.
