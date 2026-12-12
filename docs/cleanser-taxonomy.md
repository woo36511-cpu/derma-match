# Cleanser taxonomy phase 1
- Keep product IDs, category, formula hashes, approval gates, eligibility and numeric ranking unchanged.
- Orthogonal subtype metadata: legacy category or name candidate; ambiguous and unrecognized types stay unknown. Name is not verified product performance.
- Pack-to-foam is a distinct subtype. Balm is excluded from subtype totals. No assumptions about cleansing power, irritation, pH or stage.
- getRankedCleanserGroups groups the existing ranked eligible candidates; no new filter or recommendation promotion. Search rows expose cleanserClassification. Existing score breakdown gains metadata only.
- Run `node scripts/report-cleanser-subtypes.cjs` for a read-only main snapshot, distinct runtime IDs. Formula resolver/flags are proxies, not proof of external current formula/hash. Engine evidence eligibility is not live operational approval. Keep these separate from the daily strict goal totals. Name classifications need review. No survey changes, new scores or database migrations.
- Follow-up: validate official type evidence, persist formula-bound attribute records, then add calibrated purpose-based ranking with end-to-end regression and operating deployment verification.
