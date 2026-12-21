# Cleanser taxonomy phase 1
- Keep product IDs, category, formula hashes, approval gates, eligibility and numeric ranking unchanged.
- Orthogonal subtype metadata: legacy category or name candidate; ambiguous and unrecognized types stay unknown. Name is not verified product performance.
- Pack-to-foam is a distinct subtype. Balm is excluded from subtype totals. No assumptions about cleansing power, irritation, pH or stage.
- getRankedCleanserGroups groups the existing ranked eligible candidates; no new filter or recommendation promotion. Search rows expose cleanserClassification. Existing score breakdown gains metadata only.
- Run `node scripts/report-cleanser-subtypes.cjs` for a read-only main snapshot, distinct runtime IDs. Formula resolver/flags are proxies, not proof of external current formula/hash. Engine evidence eligibility is not live operational approval. Keep these separate from the daily strict goal totals. Name classifications need review. No survey changes, new scores or database migrations.
- Follow-up: validate official type evidence, persist formula-bound attribute records, then add calibrated purpose-based ranking with end-to-end regression and operating deployment verification.

## Marketed tteoksop subtype
`tteoksop` records an explicit manufacturer-marketed 떡솝 / 떡클렌저 form separately from foam, soap bar and syndet bar. It does not assert physical rheology, soap chemistry, irritation, removal efficacy or approval. Product name alone yields a candidate; exact official record identity yields reviewed format metadata. Pack soap remains unresolved unless separately verified. Existing safety gates, ranking and formula hashes are unchanged.

## Current-formula runtime direction comparison
The existing recommendation breakdown now exposes `cleanserReviewedComparison` only for an already eligible product whose canonical alias, exact name, size, source URL, ingredients and fresh domestic formula match a fresh, conflict-free reviewed direction fact with identical SHA-256. `cleanserUsagePreference` is an optional explicit comparison input; the existing survey does not supply it. Unknown values are null. Directions are not performance measurements and neither the metadata nor a preference match adds points or changes eligibility/ranking. Audit separately reports exact runtime matches, not additive approval counts. No numerical cleansing/irritation/moisture claim is inferred.

## Read-only daily runtime coverage
The catalog audit reports distinct runtime product IDs with reviewed directions, distinct matching formula lookup IDs, affirmative direction counts, unknown performance counts, and the intersection with the union of the existing basic-care diagnostic scenarios. These are separate non-additive metrics, not production approval or a complete list of all recommendation scenarios. It rejects duplicate runtime IDs, mismatched formula hashes/directions, and unsupported performance values. Missing historical runtime coverage is null rather than zero. No scheduler, deployment, scoring, approval, or user-data changes.

## Reviewed product-specific stage (diagnostic only)
An explicit current domestic manufacturer designation tied to the same verified formula can identify first, second or standalone cleansing. Only a closed vocabulary of exact reviewed stage labels is accepted; ambiguous, conflicting, negated, or missing stage evidence stays null. The existing role fact must match the verified source, and a directions value without an exact reviewed quote cannot establish stage. The optional explicit stage preference is comparison metadata only: no eligibility change, score change, mandatory second cleanser, survey change, or inference of cleansing strength, irritation, or moisture retention. Existing holds remain in force.

The daily read-only bridge separately reports the runtime product count for each explicitly reviewed stage and unknown, both overall and per subtype. Exact current formula lookup ID, hash and stage flags must match the usage ledger; missing historical stage measurements remain null. No ranking, approval, deployment or scheduler changes.
