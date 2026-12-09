import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {evaluateBatch,fingerprint} from './evaluate.mjs';
import {qualificationListings} from './qualificationListings.mjs';
import {mergeEvidence,extractAdditions} from './mergeEvidence.mjs';
// The PR event supplies the exact base of the tested merge; local review is pinned to the last verified base.
const baseline=process.env.QUALIFICATION_BASE_SHA??'8ff6c55276c264419760c58f0b1b3e47488aff2d',id='lookup:numbuzin:24';
assert.match(baseline,/^[a-f0-9]{40}$/i,'baseline must be an immutable commit SHA');
const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
const previous=n=>JSON.parse(execFileSync('git',['show',baseline+':src/data/'+n+'.json'],{encoding:'utf8',maxBuffer:50*1024*1024}));
test('serial integration exact baseline and actual evaluator, only two new facts',async()=>{
 const [base,expansion,formulas,approvals,current]=await Promise.all(['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence'].map(read));
 const eventBase=previous('catalogQualificationEvidence');
 const rows=JSON.parse(await readFile(new URL('./evidence-batches/20261206-0250-numbuzin24.json',import.meta.url),'utf8'));
 // An unrelated later evidence PR must not be mistaken for the original
 // Numbuzin24 integration. Preserve the historical row exactly, then replay
 // only that row against the current catalog with other additions retained.
 // The original-integration path still checks the complete exact base delta.
 const alreadyPublished=Object.hasOwn(eventBase,id);
 let old=eventBase;
 if(alreadyPublished){
   // Historical fields must survive exactly; later reviewed fields may be appended.
   const preserve=(prior,next)=>{
     const {facts:oldFacts,...oldMeta}=prior;
     const {facts:newFacts,...newMeta}=next;
     assert.deepEqual(newMeta,oldMeta);
     for(const [key,value] of Object.entries(oldFacts))assert.deepEqual(newFacts[key],value,key);
   };
   preserve(rows[id],eventBase[id]);
   preserve(eventBase[id],current[id]);
   // Validate all current facts through the same strict merger, including new fields.
   const without=Object.fromEntries(Object.entries(current).filter(([key])=>key!==id));
   const full=mergeEvidence({main:without,batches:[{[id]:current[id]}],formulas,listings:qualificationListings(base,expansion),fingerprint});
   assert.deepEqual(full.evidence,current);
   // Replaying the original historical batch must be a no-op on the full row.
   const replay=mergeEvidence({main:current,batches:[rows],formulas,listings:qualificationListings(base,expansion),fingerprint});
   assert.deepEqual(replay.evidence,current);
   assert.deepEqual(replay.added,[]);
   assert.deepEqual(replay.updated,[]);
   // Isolate the original two-fact integration in the current catalog; the full
   // new PR delta is checked by its own regression.
   old=without;
   current[id]=structuredClone(rows[id]);
 }else{
   assert.deepEqual(base,previous('routineLookupProducts'));
   assert.deepEqual(expansion,previous('routineLookupExpansion'));
   assert.deepEqual(formulas,previous('verifiedRoutineFormulas'));
   assert.deepEqual(approvals,previous('catalogRecommendationApprovals'));
 }
 assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));
 const listings=qualificationListings(base,expansion), scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 assert.deepEqual(extractAdditions(old,current,[id]),rows);
 const result=mergeEvidence({main:old,batches:[rows],formulas,listings,fingerprint});
 assert.deepEqual(result.evidence,current);assert.deepEqual(result.added,[id]);assert.equal(result.approvalEffect,'none');
 const again=mergeEvidence({main:current,batches:[rows],formulas,listings,fingerprint});assert.deepEqual(again.added,[]);assert.deepEqual(again.evidence,current);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(old),after=run(current);
 assert.deepEqual(before.filter(r=>r.lookupId!==id),after.filter(r=>r.lookupId!==id));
 const target=after.find(r=>r.lookupId===id);assert.equal(target.status,'hold');
 for(const gap of ['facialUse','useDirections','adult_face_use_unconfirmed','usage_unconfirmed'])assert.ok(!target.gaps.includes(gap),gap);
 for(const gap of ['official_basic_role_unconfirmed','texture_fit_unconfirmed','tolerability_review_incomplete','hydration_and_finish_fit'])assert.ok(target.gaps.includes(gap),gap);
 const summarize=arr=>({counts:arr.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),gaps:arr.flatMap(r=>r.gaps).reduce((a,g)=>(a[g]=(a[g]??0)+1,a),{})});
 console.log('SERIAL_NUMBUZIN24 '+JSON.stringify({before:summarize(before),after:summarize(after),target:{id,status:target.status,gaps:target.gaps},ready:after.filter(r=>r.status==='ready_for_integration').map(r=>({id:r.lookupId,hash:r.formulaHash,name:r.facts.name})),confirmedFacts:2,approvalEffect:'none'}));
});
