import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest,holds,selectProposal} from './proposalEligibility.mjs';
import {repository,isolate} from './proposalHandoff.mjs';
import {recover} from './recoverProposal.mjs';

const f={name:'test',category:'toner',volume:'50ml',sourceUrl:'https://example.org',ingredients:['water']};
const hash=digest(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients]));
const row={lookupId:'eligible',formulaHash:hash,status:'reviewed_basic'};
const axisId='listed:3ece0d2bd67c03c9c2e2818a';
const held=Object.keys(holds).filter(id=>id!==axisId).map(lookupId=>({...row,lookupId}));
const base={records:[{lookupId:'prior'}],version:1};
const proposal=added=>({added,registry:{...base,records:[...base.records,...added]}});
const select=p=>selectProposal('basic',p,base,{eligible:f});
test('the 15 unresolved rows stay held including changed fingerprints',()=>{
  assert.equal(held.length,15);
  assert.equal(Object.values(holds).filter(x=>x==='#1254').length,7);
  const result=select(proposal(held));
  assert.equal(result.held.length,15); assert.deepEqual(result.added,[]);assert.deepEqual(result.registry,base);
});
test('AXIS-Y SKU 45 stays independently held even after a changed fingerprint',()=>{
  assert.equal(Object.keys(holds).length,16);
  assert.equal(holds[axisId],'#1432');
  const disputed={...row,lookupId:axisId,formulaHash:'f'.repeat(64)};
  const input=proposal([disputed,row]);
  const before=JSON.stringify(input);
  const result=select(input);
  assert.deepEqual(result.held,[{lookupId:axisId,reason:'#1432'}]);
  assert.deepEqual(result.added,[row]);
  assert.deepEqual(result.registry,proposal([row]).registry);
  assert.equal(JSON.stringify(input),before);
});
test('mixed 26 rows retain only 11 planner rows unchanged in order',()=>{
  const rows=Array.from({length:11},(_,i)=>({...row,lookupId:'product:'+i}));
  const input=proposal([...held.slice(0,14),...rows,held.at(-1)]);
  const src=JSON.stringify(input);
  const r=selectProposal('basic',input,base,Object.fromEntries(rows.map(r=>[r.lookupId,f])));
  assert.deepEqual(r.added,rows); assert.deepEqual(r.registry,proposal(rows).registry);
  assert.equal(JSON.stringify(input),src);
});
test('unverified append, repeated IDs, stale formula or recheck hold cannot enter a proposal',()=>{
  for(const p of [proposal([row,row]),{...proposal([row]),registry:base},
    proposal([{...row,lookupId:'prior'}]),proposal([{...row,status:'recheck_hold'}]),
    proposal([{...row,formulaHash:'a'.repeat(64)}]),proposal([{...row,lookupId:'unknown'}])]){
    assert.throws(()=>select(p));
  }
});
test('strict uses its own audit fingerprint and the same hold list',()=>{
  const strict={lookupId:row.lookupId,catalogAudit:{status:'reviewed',formulaHash:hash}};
  const added=[held[0],strict];
  const r=selectProposal('strict',{added,approvals:added},[],{eligible:f});
  assert.deepEqual(r.approvals,[strict]); assert.equal(r.held.length,1);
});
test('same-file isolation still runs before recovery',()=>{
  const actual=JSON.parse(readFileSync('src/data/basicCareRecommendationApprovals.json','utf8'));
  const p={added:[row],registry:{...actual,records:[...actual.records,row]}};
  const r=isolate('basic',p,[{number:1371,files:[{path:'src/data/basicCareRecommendationApprovals.json'}]}]);
  assert.equal(r.blockers,'1371');
});

const baseSha='a'.repeat(40),headSha='b'.repeat(40),branch='automation/qualification-basic-aaaaaaaaaaaa';
const init={target:'basic',baseSha,branch,blob:'c'.repeat(40),action:'rebuild_current',historical:['old'],
  status:'review_required',preview:false,added:[row],candidateCount:1,proposalSha256:'f'.repeat(64)};
const {historical,...common}=init;
const retry={...common,action:'retry_pr',headSha};
const dup={...retry,action:'duplicate_open',prs:[1371]};
const result={state:'open',number:42,head:{sha:headSha,ref:branch,repo:{full_name:repository}},
  base:{sha:baseSha,ref:'main',repo:{full_name:repository}}};
const forbidden=()=>assert.fail('unexpected write');
const options={handoff:init,refresh:()=>init,createBranch:forbidden,createPull:forbidden};
test('dry run is the default and preview artifacts cannot be consumed',()=>{
  assert.equal(recover(options).created,false);
  const preview={...init,preview:true};
  assert.throws(()=>recover({...options,handoff:preview,refresh:()=>preview,apply:true}),/Invalid/);
});
test('stale orphan is rebuilt once, permission failure resumes PR only, repeat is a no-op',()=>{
  let state=init,refs=0,attempts=0;
  const action={...options,apply:true,refresh:()=>state,createBranch:h=>{
    assert.equal(h.branch,branch); refs++;state=retry;return headSha;
  },createPull:h=>{
    assert.equal(h.headSha,headSha);attempts++;
    if(attempts===1)throw Error('createPullRequest denied');
    state=dup;return result;
  }};
  assert.throws(()=>recover(action),/denied/);
  assert.equal(recover(action).number,42);
  assert.equal(recover(action).created,false);
  assert.deepEqual([refs,attempts],[1,2]);
});
test('existing branch with no PR needs no push',()=>{
  assert.equal(recover({...options,handoff:retry,refresh:()=>retry,apply:true,createPull:()=>result}).created,true);
});
test('no eligible rows, blocker, merged or closed histories and open duplicates never write',()=>{
  for(const action of ['no_eligible','blocked','review_history','duplicate_open']){
    const h={...init,action,candidateCount:0};
    assert.equal(recover({...options,handoff:h,refresh:()=>h,apply:true}).created,false);
  }
});
test('handoff tampering, changed main, changed candidate and moving head stop the PR',()=>{
  for(const change of [{baseSha:headSha},{added:[]},{proposalSha256:'bad'},{branch:'main'}]){
    assert.throws(()=>recover({...options,apply:true,refresh:()=>({...retry,...change})}),/Stale/);
  }
  for(const change of [{headSha:baseSha},{action:'blocked'},{blob:baseSha},{baseSha:headSha}]){
    let i=0;
    assert.throws(()=>recover({...options,handoff:retry,apply:true,refresh:()=>i++?{...retry,...change}:retry}),/changed/);
  }
});
test('concurrent open stops POST; a mismatched response is an error',()=>{
  let i=0;
  assert.equal(recover({...options,handoff:retry,apply:true,refresh:()=>i++?dup:retry}).created,false);
  assert.throws(()=>recover({...options,handoff:retry,apply:true,refresh:()=>retry,
    createPull:()=>({...result,head:{...result.head,sha:baseSha}})}),/mismatch/);
});
test('both workflow lanes are read-only, preserve planning and require a handoff artifact',()=>{
  const workflow=readFileSync('.github/workflows/qualification-approval-proposal.yml','utf8');
  assert.doesNotMatch(workflow,/contents: write|pull-requests: write|gh pr create|git push|recoverProposal\.mjs --/);
  for(const target of ['strict','basic']){
    assert.ok(workflow.includes('proposalHandoff.mjs '+target+' '));
    assert.ok(workflow.includes(target+'-proposal-handoff.json\n          if-no-files-found: error'));
  }
  assert.match(workflow,/npm ci/);assert.match(workflow,/legacyHoldRecheck.test.js/);
});
