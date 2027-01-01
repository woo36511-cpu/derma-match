#!/usr/bin/env bash
set -euo pipefail
export CI=true
node --test scripts/publish-survey-formulas.test.mjs scripts/catalog-resilience.test.mjs scripts/official-routine-catalog.test.mjs scripts/import-oliveyoung-feed.test.mjs scripts/roundlab-catalog-watch.test.mjs scripts/review-official-catalog-formulas.test.mjs scripts/build-catalog-review-queue.test.mjs scripts/build-catalog-recheck-queue.test.cjs scripts/listedFormulaBridge.test.cjs scripts/listedFormulaPipeline.test.mjs
npm run test:db
npm run test:auth
# Reject a failed candidate immediately so independent lanes retain time to run.
# With no failures Jest still runs the complete suite; no test filters are used.
npm test -- --watchAll=false --runInBand --bail=1
npx eslint src --max-warnings 0
npm run build
