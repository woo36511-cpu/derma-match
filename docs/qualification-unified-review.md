# Qualification review routing

The current strict profile planner, restricted basic-care planner, and historical
measurement-only restoration reviewer remain separate eligibility contracts.
They must not be treated as competing sources of truth for collector work.

The Qualification approval proposal workflow now publishes the
`unified-qualification-review-queue` artifact from the exact same checkout's
complete strict evaluation, real runtime-validated planner outputs, and legacy
hold recheck. Use `rows[].lane` for one action per lookup ID. Read the retained
`routeInfo` for evidence lineage and eventual broader-scope review.

- `ready_basic` / `ready_strict`: review actual append-only proposals before
  registry publication; do not request more generic eligibility evidence.
- `collect_basic` / `collect_strict`: collect only the listed missing public
  facts. Prioritize all four primary categories equally; sunscreen comes last.
  The practical assessor identifies missing public facts before any measured
  fit or efficacy claim; an ordinary caution does not imply a confirmed harm.
- `legacy_recheck`: recheck the existing ID, never create a replacement.
- `existing_review`, `identity_review`, `policy_review`: investigate the stated
  conflict or blocker; do not bypass the gate by changing SKU or approval type.
- Existing registry, excluded, and manual-review rows are not new approvals.

All raw per-route artifacts are retained. Only actual validated proposals may
progress to the existing serial approval workflow; no automatic merge or
deployment was added. Preserve formula hashes, saved routines, experience
identity, consent and cohort limits. Explicit safety or source conflicts block
new strict/basic proposals; a matching existing catalog identity remains
available as a historical record but is not eligible for recommendation while
the conflict is unresolved.

The optional provisional comparison also reserves both approval ledgers and
uses the same explicit safety and stock/discontinuation checks. Its result
remains a grade-C comparison, never an approved recommendation.
