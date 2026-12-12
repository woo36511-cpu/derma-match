import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {evaluateBatch,fingerprint} from './evaluate.mjs';
import {qualificationListings} from './qualificationListings.mjs';
import {reconcileBatches} from './reconcileBatches.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../../src/data/'+name+'.json',import.meta.url),'utf8'));
test('Bioderma independent December 6 official descriptive facts: verified identities, unchanged unrelated outcomes, no approval',async()=>{
 const [base,expansion,formulas,approvals,main]=await Promise.all(['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence'].map(read));
 const rows=JSON.parse(await readFile(new URL('./evidence-batches/20261206-0050-bioderma-cleanser-moisturizer.json',import.meta.url),'utf8'));
 const listings=qualificationListings(base,expansion);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const ids=Object.keys(rows).sort(), targets=new Set(ids), batches=[{name:'bioderma',rows}];
 const beforeSnapshot=JSON.stringify({main,formulas,approvals});
 for(const id of ids)assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(main),merged=reconcileBatches({main,batches,formulas,listings});
 assert.deepEqual(merged.blocked,[]);assert.deepEqual([...merged.added].sort(),ids.filter(id=>!Object.hasOwn(main,id)));
 const after=evaluate(merged.evidence);
 assert.deepEqual(after.filter(r=>!targets.has(r.lookupId)),before.filter(r=>!targets.has(r.lookupId)));
 for(const id of ids){const r=after.find(x=>x.lookupId===id);assert.equal(r.status,'hold');assert.ok(r.gaps.includes('tolerability_review_incomplete'));assert.ok(r.gaps.includes('texture_fit_unconfirmed'));}
 assert.ok(after.find(x=>x.lookupId==='lookup:bioderma:1433').gaps.includes('ingredient_caution_review'));
 const repeat=reconcileBatches({main:merged.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.evidence,merged.evidence);
 assert.equal(JSON.stringify({main,formulas,approvals}),beforeSnapshot);
 console.log('BIODERMA_OFFICIAL_0050 '+JSON.stringify({added:merged.added,confirmedFacts:Object.values(rows).reduce((n,r)=>n+Object.keys(r.facts).length,0),targets:after.filter(r=>targets.has(r.lookupId)).map(({lookupId,status,gaps})=>({lookupId,status,gaps})),approvalEffect:'none'}));
});
