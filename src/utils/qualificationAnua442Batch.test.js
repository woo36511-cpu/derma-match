/** @jest-environment node */
import { execFileSync } from "node:child_process";

// The production reconciliation CLI is native ESM (including import.meta).
// Exercise the real modules in Node 22 rather than transpiling them to Jest CJS.
test("Anua 442 descriptive batch is current, idempotent and not an approval", () => {
  const source = `
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fingerprint, evaluateBatch } from './scripts/qualification/evaluate.mjs';
import { reconcileBatches } from './scripts/qualification/reconcileBatches.mjs';
import { qualificationListings } from './scripts/qualification/qualificationListings.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const data=n=>read('src/data/'+n+'.json');
const batch=read('scripts/qualification/evidence-batches/anua442-20261220-1450.json');
const evidence=data('catalogQualificationEvidence'), formulas=data('verifiedRoutineFormulas');
const approvals=data('catalogRecommendationApprovals'), alternate=data('basicCareAlternateEvidence');
const listings=qualificationListings(data('routineLookupProducts'),data('routineLookupExpansion'),data('retailRoutineLookup'),data('listedFormulaSources'));
const scopeCheck=createRequire(resolve('package.json'))('./src/utils/getAdultFacialScopeIssue.js');
const id='lookup:anua:442';
const original=JSON.stringify({evidence,formulas,approvals,alternate});
const batches=[{name:'anua442',rows:batch}], input={formulas,listings,batches};
assert.equal(fingerprint(formulas[id]),batch[id].formulaHash);
const merged=reconcileBatches({main:evidence,...input});
assert.deepEqual(merged.blocked,[]);
assert.deepEqual(merged.added,[id]);
assert.equal(merged.approvalEffect,'none');
const replay=reconcileBatches({main:merged.evidence,...input});
assert.deepEqual(replay.blocked,[]);
assert.deepEqual(replay.added,[]);
assert.deepEqual(replay.updated,[]);
assert.deepEqual(replay.evidence,merged.evidence);
for(const key of Object.keys(evidence))assert.deepEqual(merged.evidence[key],evidence[key]);
const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,alternateEvidenceById:alternate,scopeCheck});
const before=run(evidence),after=run(merged.evidence);
assert.deepEqual(after.filter(x=>x.lookupId!==id),before.filter(x=>x.lookupId!==id));
const prior=before.find(x=>x.lookupId===id),row=after.find(x=>x.lookupId===id);
assert.equal(prior.status,'hold');
assert.equal(row.status,'hold');
assert.equal(row.draft,undefined);
assert.ok(!row.gaps.includes('useDirections'));
assert.ok(!row.gaps.includes('usage_unconfirmed'));
for(const k of ['facialUse','skinTarget','tolerabilityReview'])assert.equal(batch[id].facts[k],undefined);
assert.equal(JSON.stringify({evidence,formulas,approvals,alternate}),original);
console.log('ANUA442_BATCH '+JSON.stringify({id,formulaHash:batch[id].formulaHash,before:prior.gaps,after:row.gaps,status:row.status,approvalEffect:'none'}));
`;
  const output=execFileSync(process.execPath,["--input-type=module","--eval",source],{cwd:process.cwd(),encoding:"utf8",timeout:100000});
  expect(output).toContain("ANUA442_BATCH ");
  console.log(output.trim());
},120000);
