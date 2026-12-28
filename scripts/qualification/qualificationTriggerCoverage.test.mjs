import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../../.github/workflows/qualification-approval-proposal.yml',import.meta.url),'utf8');
const directInputs=[
  "src/data/cleanserOfficialFormats.json",
  "src/data/qualificationFunctionalReviewRecords.json",
  "src/utils/discontinuedProducts.js",
  "src/utils/productExperienceIdentity.js"
];
test('reviewed cleanser, functional and identity changes trigger both proposal paths',()=>{
 for(const event of ['pull_request','push']){
  const section=workflow.split('\n  '+event+':\n')[1]?.split(/\n  [a-z_]+:/)[0];
  assert.ok(section, event+' trigger missing');
  for(const input of directInputs) assert.ok(section.includes("      - '"+input+"'"),event+' does not watch '+input);
 }
});
test('scheduled and manual re-evaluation remain enabled; no freshness bypass',()=>{
 assert.match(workflow,/\n  workflow_dispatch:/);
 assert.match(workflow,/\n  schedule:\n/);
 assert.match(workflow,/Check daily minimum runtime regression/);
 assert.match(workflow,/Check legacy restoration and restricted basic-care runtime/);
});

// Direct runtime imports are inputs to both review events, not just push.
const runtimeInputs=[
  "src/utils/qualificationFunctionalReview.js",
  "src/data/qualificationFunctionalReviewRecords.json",
  "src/data/basicCareRecommendationApprovals.json",
  "src/data/basicCareAlternateEvidence.json",
  "src/utils/basicCareEvidenceFacts.js",
  "src/utils/fieldEvidenceTiers.js",
  "src/utils/basicCareReviewEvidence.js",
  "src/utils/practicalBasicCareReview.js",
  "src/utils/qualificationEvidenceBlocker.js",
  "src/utils/legacyBasicCareRestoration.js",
  "src/utils/dailyBasicCareReview.js",
  "src/utils/dailyFormulaFit.js",
  "src/utils/publicProductComparison.js",
  "src/data/verifiedRoutineFormulas.json",
  "src/data/catalogQualificationEvidence.json",
  "src/data/catalogRecommendationApprovals.json",
  "src/data/routineLookupProducts.json",
  "src/data/routineLookupExpansion.json",
  "src/data/retailRoutineLookup.json",
  "src/data/listedFormulaSources.json",
  "src/utils/qualificationListings.js",
  "src/utils/getAdultFacialScopeIssue.js",
  "src/utils/discontinuedProducts.js",
  "src/utils/qualificationAvailabilityBlocked.js",
  "src/utils/cleanserUsageEvidence.js",
  "src/utils/provisionalCareCandidates.js",
  "src/utils/routineLookup.js",
  "src/utils/productCatalog.js",
  "src/utils/relatedBasicCareApprovalConflict.js",
  "src/utils/basicCareSlotPolicy.js",
  "src/utils/qualificationFunctionalReviewRecords.js"
];
const covers=(pattern,path)=>new RegExp('^'+pattern.split(/(\*\*|\*)/).map(s=>s==='**'?'.*':s==='*'?'[^/]*':s.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('')+'$').test(path);
test('runtime direct imports and functional bridge trigger both planners',()=>{
 for(const event of ['pull_request','push']){
  const section=workflow.split('\n  '+event+':\n')[1]?.split(/\n  [a-z_]+:/)[0];
  assert.ok(section,event);
  const patterns=[...section.matchAll(/^      - '([^']+)'$/gm)].map(m=>m[1]);
  for(const input of runtimeInputs) assert.ok(patterns.some(p=>covers(p,input)),event+' does not watch '+input);
 }
});
