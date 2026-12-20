/** @jest-environment node */
import {execFileSync} from "node:child_process";
test("Four legacy hold evidence rows are current, additive, idempotent and preserve strict holds",()=>{
  const source = `
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fingerprint,evaluateBatch} from './scripts/qualification/evaluate.mjs';
import {reconcileBatches} from './scripts/qualification/reconcileBatches.mjs';
import {qualificationListings} from './scripts/qualification/qualificationListings.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8')),data=n=>read('src/data/'+n+'.json');
const batch=read('scripts/qualification/evidence-batches/legacy-four-20261220-2345.json'),evidence=data('catalogQualificationEvidence'),formulas=data('verifiedRoutineFormulas'),approvals=data('catalogRecommendationApprovals'),alternate=data('basicCareAlternateEvidence');
const listings=qualificationListings(data('routineLookupProducts'),data('routineLookupExpansion'),data('retailRoutineLookup'),data('listedFormulaSources'));
const scopeCheck=createRequire(resolve('package.json'))('./src/utils/getAdultFacialScopeIssue.js');
const ids=Object.keys(batch).sort(),snapshot=JSON.stringify({evidence,formulas,approvals,alternate});
assert.equal(ids.length,4);
for(const id of ids){
 assert.equal(fingerprint(formulas[id]),batch[id].formulaHash);
 assert.equal(approvals.find(r=>r.lookupId===id)?.catalogAudit?.status,'recheck_hold');
 for(const k of ['texture','skinTarget','tolerabilityReview','riskResolution','fitBand','rinseComfort'])assert.equal(batch[id].facts[k],undefined);
}
const input={formulas,listings,batches:[{name:'legacy-four',rows:batch}]};
const merged=reconcileBatches({main:evidence,...input});
assert.deepEqual(merged.blocked,[]);
assert.deepEqual(merged.added,ids);
assert.equal(merged.approvalEffect,'none');
for(const id of Object.keys(evidence))assert.deepEqual(merged.evidence[id],evidence[id]);
const replay=reconcileBatches({main:merged.evidence,...input});
assert.deepEqual(replay.blocked,[]);assert.deepEqual(replay.added,[]);assert.deepEqual(replay.updated,[]);assert.deepEqual(replay.evidence,merged.evidence);
const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,alternateEvidenceById:alternate,scopeCheck});
const before=run(evidence),after=run(merged.evidence),targets=new Set(ids);
assert.deepEqual(after.filter(x=>!targets.has(x.lookupId)),before.filter(x=>!targets.has(x.lookupId)));
for(const id of ids){const x=after.find(r=>r.lookupId===id);assert.equal(x.status,'hold');assert.equal(x.draft,undefined);}
assert.equal(JSON.stringify({evidence,formulas,approvals,alternate}),snapshot);
console.log('LEGACY_FOUR_BATCH '+JSON.stringify({rows:after.filter(x=>targets.has(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps})),approvalEffect:'none'}));
`;
 const out=execFileSync(process.execPath,["--input-type=module","--eval",source],{cwd:process.cwd(),encoding:"utf8",timeout:100000});
 expect(out).toContain("LEGACY_FOUR_BATCH ");console.log(out.trim());
},120000);
