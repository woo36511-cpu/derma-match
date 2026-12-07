import test from 'node:test';
import assert from 'node:assert/strict';
import {approvalRegistryBlockers,buildPriorityQueue} from './approvalQueue.mjs';
test('guard uses actual registry changes, not branch names',()=>{
 assert.deepEqual(approvalRegistryBlockers([
  {number:1,headRefName:'automation/qualification-research',files:[{path:'scripts/qualification/research.json'}]},
  {number:2,headRefName:'renamed-proposal',files:[{path:'src/data/basicCareRecommendationApprovals.json'}]},
  {number:3,files:[{path:'src/data/catalogRecommendationApprovals.json'}]}
 ]),[2,3]);
 assert.throws(()=>approvalRegistryBlockers([{number:4,files:null}]));
 assert.throws(()=>approvalRegistryBlockers([{number:4,files:Array.from({length:100},()=>({path:'a'}))}]));
});
test('prioritize fewer gaps within each slot, rotate brands within equal gaps',()=>{
 const mk=(id,category,missing)=>({lookupId:id,category,missing});
 const pending=[mk('lookup:a:1','cleanser',['x']),mk('lookup:a:2','cleanser',['x']),
  mk('lookup:b:1','cleanser',['x','y']),mk('lookup:c:1','cleanser',['explicit_category_safety_review']),
  mk('lookup:d:1','toner',['x']),mk('lookup:e:1','serum',['x']),mk('lookup:f:1','moisturizer',['x'])];
 const formulas=Object.fromEntries(pending.map(p=>[p.lookupId,{category:p.category,name:p.lookupId,sourceUrl:'https://example.com'}]));
 const groups=buildPriorityQueue({needsEvidence:pending,added:[],blocked:[{lookupId:'lookup:b:1',reason:'fixture'}]},formulas,3);
 assert.deepEqual(groups[0].next.map(x=>x.lookupId),['lookup:a:1','lookup:c:1','lookup:a:2']);
 assert.equal(groups[0].reviewOnly,1);
 assert.deepEqual(groups[0].missingCounts,{x:3,y:1,explicit_category_safety_review:1});
 assert.deepEqual(groups[0].blockedReasons,{fixture:1});
 assert.deepEqual(groups.map(g=>g.next.length),[3,1,1,1]);
});

test('known policy blockers are retained in a separate queue and cannot consume actionable slots',()=>{
 const a={lookupId:'lookup:a:1',category:'cleanser',missing:['explicit_category_safety_review']};
 const b={lookupId:'lookup:b:1',category:'cleanser',missing:['x','y']};
 const formulas=Object.fromEntries([a,b].map(x=>[x.lookupId,{category:x.category,name:x.lookupId,sourceUrl:'https://example.com'}]));
 const [g]=buildPriorityQueue({needsEvidence:[a,b],blocked:[],added:[]},formulas,1,{[a.lookupId]:'ingredient_caution'});
 assert.equal(g.pending,2);assert.equal(g.actionable,1);assert.equal(g.deferredCount,1);assert.equal(g.reviewOnly,0);
 assert.equal(g.deferred[0].lookupId,a.lookupId);assert.equal(g.next[0].lookupId,b.lookupId);
});
