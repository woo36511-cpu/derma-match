import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {evaluateBatch,fingerprint} from './evaluate.mjs';
import {qualificationListings} from './qualificationListings.mjs';
import {reconcileBatches} from './reconcileBatches.mjs';
import {mergeEvidence} from './mergeEvidence.mjs';
const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
test('Serial Bioderma integration: exact existing records preserved and current formula gates',async()=>{
 const [base,expansion,formulas,approvals,published]=await Promise.all(['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence'].map(read));
 const rows=JSON.parse(await readFile(new URL('./evidence-batches/20261206-0050-bioderma-cleanser-moisturizer.json',import.meta.url),'utf8'));
 const ids=['lookup:bioderma:1433','lookup:bioderma:1474'];
 assert.deepEqual(Object.keys(rows).sort(),ids);
 const listings=qualificationListings(base,expansion),scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const baseline=Object.fromEntries(Object.entries(published).filter(([id])=>!ids.includes(id)));
 const snapshot=JSON.stringify({published,baseline,formulas,approvals,rows,listings});
 for(const id of ids){assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));assert.deepEqual(published[id],rows[id]);}
 const batches=[{name:'bioderma-0050',rows}];
 const result=reconcileBatches({main:baseline,formulas,listings,batches});
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,ids);assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 assert.deepEqual(mergeEvidence({main:baseline,formulas,listings,batches:[rows],fingerprint}).evidence,published);
 const again=reconcileBatches({main:published,formulas,listings,batches});
 assert.deepEqual(again.added,[]);assert.deepEqual(again.blocked,[]);assert.deepEqual(again.skipped.map(x=>x.id),ids);assert.deepEqual(again.evidence,published);
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(baseline),after=evaluate(published),prior=new Map(before.map(r=>[r.lookupId,r]));
 assert.equal(before.length,after.length);
 for(const row of after){if(!ids.includes(row.lookupId)){assert.deepEqual(row,prior.get(row.lookupId));continue;}
  assert.equal(row.status,'hold');assert.equal(prior.get(row.lookupId).status,'hold');assert.equal(row.draft,undefined);assert.equal(row.estimates.hydrationLevel,null);assert.equal(row.estimates.sensitivitySafe,false);
  assert.ok(row.gaps.includes('texture_fit_unconfirmed'));assert.ok(row.gaps.includes('tolerability_review_incomplete'));assert.ok(row.gaps.length<prior.get(row.lookupId).gaps.length);}
 assert.ok(after.find(r=>r.lookupId===ids[0]).gaps.includes('ingredient_caution_review'));
 assert.equal(JSON.stringify({published,baseline,formulas,approvals,rows,listings}),snapshot);
 console.log('SERIAL_BIODERMA_0050 '+JSON.stringify({before:Object.keys(baseline).length,after:Object.keys(published).length,targets:after.filter(r=>ids.includes(r.lookupId)).map(r=>({id:r.lookupId,gaps:r.gaps,status:r.status})),approvalEffect:'none'}));
});
