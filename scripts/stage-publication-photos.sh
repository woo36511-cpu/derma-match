#!/usr/bin/env bash
set -euo pipefail
python -m pip install Pillow==12.0.0
python -m unittest discover -s scripts/product-photo-audit -p 'test_*.py' -v
PHOTO_AUDIT_EXPORT="$RUNNER_TEMP/photo-index.json" npm test -- --watchAll=false --runInBand --runTestsByPath src/utils/routineLookup.photoAudit.test.js src/components/ProductPhotoSource.test.jsx
python scripts/product-photo-audit/stage_thumbnail_batch.py --effective "$RUNNER_TEMP/photo-index.json" --photos src/data/officialProductPhotos.json --sources src/data/productPhotoSources.json --candidates "$RUNNER_TEMP/photo-evidence/state.json" --ledger "$RUNNER_TEMP/photo-evidence/ledger.json" --approvals "$RUNNER_TEMP/photo-evidence/approvals.json" --policy "$RUNNER_TEMP/photo-evidence/policy.json" --research "$RUNNER_TEMP/photo-evidence/research.json" --bundled src/data/bundledProductPhotos.json --out "$RUNNER_TEMP/photo-proposal"
cat "$RUNNER_TEMP/photo-proposal/publication-report.json"
# Do not rewrite unchanged photo maps or publish unapproved candidates.
if python -c 'import json,sys; sys.exit(0 if json.load(open(sys.argv[1]))["readyCount"] else 1)' "$RUNNER_TEMP/photo-proposal/publication-report.json"; then
  cp "$RUNNER_TEMP/photo-proposal/officialProductPhotos.json" src/data/officialProductPhotos.json
  cp "$RUNNER_TEMP/photo-proposal/productPhotoSources.json" src/data/productPhotoSources.json
fi
