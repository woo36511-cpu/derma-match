import test from 'node:test';
import assert from 'node:assert/strict';
import {approvalRegistryBlockers,buildPriorityQueue} from './approvalQueue.mjs';
import {changedRegistryRows,changedIdentityRows,isolateApprovalCandidates} from './approvalIsolation.mjs';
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


test('independent approval ledgers isolate only overlapping identities while serializing shared files',()=>{
 const strict='src/data/catalogRecommendationApprovals.json',basic='src/data/basicCareRecommendationApprovals.json';
 const make=(lookupId,name,ingredients,formulaHash)=>({lookupId,name,ingredients,formulaHash});
 const a=make('listed:a','Candidate A',['water','glycerin'],'ha'),b=make('listed:b','Candidate B',['water','panthenol'],'hb'),c=make('listed:c','Candidate C',['water','betaine'],'hc'),d=make('listed:d','Candidate D',['water','urea'],'hd');
 const formulas=Object.fromEntries([a,b,c,d].map(x=>[x.lookupId,x]));
 const prs=[{number:243,files:[{path:strict}]},{number:999,files:[{path:'research.json'}]}];
 const unrelated={row:{lookupId:'lookup:nomadia:12',name:'Old cleanser',fullIngredients:['water','soap']}};
 const args={target:'basic',added:[a,b,c,d],formulas,readOpposite:()=>[unrelated]};
 assert.deepEqual(isolateApprovalCandidates(prs,args),{blockers:[],eligible:[a,b,c,d],excluded:[]});
 const overlap=[{row:{lookupId:'listed:a',name:'Alias A'}},{row:{lookupId:'lookup:alias:b',name:'Other B',formulaHash:'hb'}},{row:{lookupId:'lookup:alias:c',name:'Other C',fullIngredients:['water','betaine']}}];
 assert.deepEqual(isolateApprovalCandidates(prs,{...args,readOpposite:()=>overlap}),{blockers:[],eligible:[d],excluded:[{lookupId:'listed:a',prs:[243]},{lookupId:'listed:b',prs:[243]},{lookupId:'listed:c',prs:[243]}]});
 assert.deepEqual(isolateApprovalCandidates([...prs,{number:1202,files:[{path:basic}]}],args),{blockers:[1202],eligible:[],excluded:[]});
 assert.throws(()=>isolateApprovalCandidates([{number:1,files:null}],args));
 assert.throws(()=>isolateApprovalCandidates(prs,{...args,readOpposite:()=>null}));
 assert.throws(()=>isolateApprovalCandidates(prs,{...args,readOpposite:()=>[{row:{lookupId:'unknown'}}]}));
 const old=[{lookupId:'old',name:'Original',fullIngredients:['a']}],next=[{lookupId:'old',name:'Changed',fullIngredients:['b']},{lookupId:'new',name:'New',fullIngredients:['c']}];
 assert.deepEqual(changedRegistryRows(old,next).map(x=>[x.side,x.row.lookupId]),[['before','old'],['after','old'],['after','new']]);
 assert.deepEqual(changedIdentityRows({'lookup:x':{ingredients:['a']}},{'lookup:x':{ingredients:['b']}}).map(x=>[x.side,x.row.lookupId]),[['before','lookup:x'],['after','lookup:x']]);
 assert.throws(()=>changedRegistryRows([{lookupId:'dup'},{lookupId:'dup'}],[]));
});


test('same registry lock stages unrelated review candidates without releasing shared writes',()=>{
 const basic='src/data/basicCareRecommendationApprovals.json',strict='src/data/catalogRecommendationApprovals.json';
 const make=(lookupId,name,ingredients,formulaHash)=>({lookupId,name,ingredients,formulaHash});
 const a=make('listed:a','Pending A',['water','glycerin'],'ha'),b=make('listed:b','Unrelated B',['water','urea'],'hb'),c=make('listed:c','Candidate C',['water','panthenol'],'hc');
 const formulas=Object.fromEntries([a,b,c].map(x=>[x.lookupId,x]));
 const prs=[{number:1246,files:[{path:basic}]},{number:123,files:[{path:strict}]},{number:9,files:[{path:'research.json'}]}];
 const args={target:'basic',added:[a,b,c],formulas,readOpposite:(pr,kind)=>{
  assert.equal(kind,pr.number===1246?'basic':'strict');
  return pr.number===1246?[{row:a,formula:a}]:[{row:{lookupId:'lookup:alias:c',name:'Other C',formulaHash:'hc'}}];
 }};
 assert.deepEqual(isolateApprovalCandidates(prs,args),{blockers:[1246],eligible:[],excluded:[]});
 assert.deepEqual(isolateApprovalCandidates(prs,{...args,stageWhenBlocked:true}),{blockers:[1246],eligible:[],excluded:[{lookupId:'listed:a',prs:[1246]},{lookupId:'listed:c',prs:[123]}],staged:[b]});
 assert.throws(()=>isolateApprovalCandidates(prs,{...args,stageWhenBlocked:true,readOpposite:()=>null}));
});
