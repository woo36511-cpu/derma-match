import test from 'node:test';
import assert from 'node:assert/strict';
import {buildUnifiedReviewQueue} from './unifiedReviewQueue.mjs';
const ids=['ready','both','hold','strict','existing','research','hard','excluded','manual'];
const formulas=Object.fromEntries(ids.map(id=>[id,{name:id,category:'toner',sourceUrl:'https://example.test/'+id}]));
const row=(lookupId,extra={})=>({lookupId,...extra});
const args={
 formulas,
 strictReport:{results:ids.map(id=>row(id,{status:id==='excluded'?'excluded':id==='both'?'ready_for_integration':id==='existing'?'existing_reviewed':'hold',formulaHash:id,gaps:id==='hard'?['explicit_safety_review']:['texture']})),holisticQueue:[{deferredReview:[]}]},
 strictPlan:{added:[row('both',{catalogAudit:{formulaHash:'both'}})],reviewQueue:['ready','strict','research','hard'].map(id=>row(id,{gaps:['texture']})),deferred:[],blocked:[]},
 basicPlan:{added:['ready','both'].map(id=>row(id,{formulaHash:id})),needsEvidence:[row('research',{missing:['official_face_use']})],blocked:[row('research',{reason:'ingredient_caution'})],practicalResearch:[row('research',{formulaHash:'research',missing:['official_use_directions']})],priorityQueue:[{deferred:[row('research',{reason:'ingredient_caution'})]}]},
 legacyReport:{results:[row('hold',{status:'hard_hold',existingId:42,gaps:['safety']})]},
 strictRegistry:[row('existing',{catalogAudit:{status:'reviewed'}}),row('hold',{catalogAudit:{status:'recheck_hold'}})],basicRegistry:{records:[]}
};
test('one current identity gets one action; readiness, hard safety and stable legacy hold take precedence',()=>{
 const before=JSON.stringify(args),out=buildUnifiedReviewQueue(args),byId=Object.fromEntries(out.rows.map(r=>[r.lookupId,r]));
 assert.equal(out.rows.length,ids.length);assert.equal(new Set(out.rows.map(r=>r.lookupId)).size,ids.length);
 assert.equal(byId.ready.lane,'ready_basic');assert.equal(byId.both.lane,'ready_strict');assert.equal(byId.hold.lane,'legacy_recheck');
 assert.equal(byId.strict.lane,'collect_strict');assert.equal(byId.existing.lane,'existing_strict');assert.equal(byId.research.lane,'collect_basic');
 assert.deepEqual(byId.research.missing,['official_use_directions']);assert.deepEqual(byId.research.routeInfo.strict.queueGaps,['texture']);
 assert.equal(byId.hard.lane,'policy_review');assert.equal(byId.excluded.lane,'excluded');assert.equal(byId.manual.lane,'manual_review');
 assert.deepEqual(out.overlap,{bothResearch:1,basicReadyInStrictResearch:1,bothProposed:1});
 assert.equal(out.approvalEffect,'none');assert.equal(JSON.stringify(args),before);
});
test('fail closed on incomplete evaluation, duplicate rows, stale or safety-conflicting proposals',()=>{
 for(const x of [
  {...args,strictReport:{...args.strictReport,results:args.strictReport.results.slice(1)}},
  {...args,basicPlan:{...args.basicPlan,added:[...args.basicPlan.added,args.basicPlan.added[0]]}},
  {...args,basicPlan:{...args.basicPlan,added:[row('ready',{formulaHash:'stale'})]}},
  {...args,basicPlan:{...args.basicPlan,added:[row('hard',{formulaHash:'hard'})]}},
  {...args,basicPlan:{...args.basicPlan,added:[row('hold',{formulaHash:'hold'})]}}
 ])assert.throws(()=>buildUnifiedReviewQueue(x));
});
