#!/usr/bin/env bash
set -euo pipefail
# Pin all evidence to one immutable branch commit; execute only main's reviewed code.
git fetch --no-tags origin refs/heads/dearsince/photo-collection-pilot-20261204
evidence_sha=$(git rev-parse FETCH_HEAD)
mkdir -p "$RUNNER_TEMP/photo-evidence"
git show "$evidence_sha:docs/dearsince-photo-collector-checkpoint.json" > "$RUNNER_TEMP/photo-evidence/state.json"
git show "$evidence_sha:docs/dearsince-photo-audit-state.json" > "$RUNNER_TEMP/photo-evidence/ledger.json"
git show "$evidence_sha:scripts/product-photo-audit/approved-thumbnail-evidence.json" > "$RUNNER_TEMP/photo-evidence/approvals.json"
git show "$evidence_sha:scripts/product-photo-audit/policy.seed.json" > "$RUNNER_TEMP/photo-evidence/policy.json"

# Keep reviewed alternate source registrations in the SAME immutable snapshot.
if git cat-file -e "$evidence_sha:docs/dearsince-google-image-research-20261222.json" 2>/dev/null; then
  git show "$evidence_sha:docs/dearsince-google-image-research-20261222.json" > "$RUNNER_TEMP/photo-evidence/research.json"
else
  printf '{"records":[]}\n' > "$RUNNER_TEMP/photo-evidence/research.json"
fi
