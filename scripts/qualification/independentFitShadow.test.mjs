import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {qualificationListings} from './qualificationListings.mjs';
import {independentFitShadow} from './independentFitShadow.mjs';
import {fingerprint} from './evaluate.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const [base,expansion,formulas,approvals,evidenceById,observationsById]=['../../src/data/routineLookupProducts.json','../../src/data/routineLookupExpansion.json','../../src/data/verifiedRoutineFormulas.json','../../src/data/catalogRecommendationApprovals.json','../../src/data/catalogQualificationEvidence.json','./shadow-observations/20261205-independent-fit.json'].map(read);
const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
const args={listings:qualificationListings(base,expansion),formulas,approvals,evidenceById,scopeCheck};
test('dry and light can coexist without changing actual strict outcomes or generating scores',()=>{
 const id='lookup:aestura:1117';assert.equal(observationsById[id].formulaHash,fingerprint(formulas[id]));
 const snapshot=structuredClone({formulas,approvals,evidenceById,observationsById});
 const baseline=independentFitShadow(args),pilot=independentFitShadow({...args,observationsById});
 const row=pilot.rows.find(x=>x.lookupId===id);
 assert.equal(row.texture.value,'light');assert.equal(row.hydration.audience,'dry');assert.equal(row.templateMismatch,true);assert.equal(row.strictStatus,'hold');assert.ok(row.strictGaps.includes('tolerability_review_incomplete'));
 assert.deepEqual(pilot.strictCounts,baseline.strictCounts);assert.deepEqual(pilot.rows.filter(x=>x.lookupId!==id),baseline.rows.filter(x=>x.lookupId!==id));
 for(const x of pilot.rows){assert.equal(x.routineEligible,false);assert.equal(x.rankingEligible,false);assert.equal(x.purchaseEligible,false);assert.equal(x.hydrationLevel,null);assert.equal(x.sensitivitySafe,false);}
 assert.deepEqual({formulas,approvals,evidenceById,observationsById},snapshot);
 console.log('INDEPENDENT_FIT_SHADOW '+JSON.stringify({baseline:baseline.counts,pilot:pilot.counts,strictCounts:pilot.strictCounts,case:row}));
});
test('stale hash, wrong source, unknown audience and exclusions fail closed',()=>{
 const id='lookup:aestura:1117',original=observationsById[id];
 for(const changed of [{...original,formulaHash:'0'.repeat(64)},{...original,sourceUrl:'https://example.com'},{...original,hydration:null}]){
 const row=independentFitShadow({...args,observationsById:{[id]:changed}}).rows.find(x=>x.lookupId===id);assert.equal(row.hydration,null);assert.equal(row.templateMismatch,false);assert.equal(row.routineEligible,false);}
 const row=independentFitShadow({...args,scopeCheck:p=>p?.id===id?'test exclusion':scopeCheck(p),observationsById}).rows.find(x=>x.lookupId===id);
 assert.equal(row.strictStatus,'excluded');assert.equal(row.texture,null);assert.equal(row.hydration,null);assert.equal(row.routineEligible,false);
});
