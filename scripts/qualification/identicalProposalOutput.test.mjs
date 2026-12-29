import test from 'node:test';
import assert from 'node:assert/strict';
import {findIdenticalProposal,blobId} from './identicalProposalOutput.mjs';
import {repository as repo,github} from './proposalHandoff.mjs';

const a='a'.repeat(40), b='b'.repeat(40), c='c'.repeat(40);
const prefix='automation/qualification-basic-', current=prefix+a.slice(0,12), old=prefix+'2e28be4eb2b5';
const ref=(name,head=b)=>({ref:'refs/heads/'+name,object:{type:'commit',sha:head}});
const pr=(name,state='open',merged_at=null)=>({number:1371,state,merged_at,
  head:{ref:name,sha:b,repo:{full_name:repo}},base:{ref:'main',repo:{full_name:repo}}});
const row={lookupId:'x'}, proposal={added:[row],registry:{records:[row]}};
const blob=blobId(JSON.stringify(proposal.registry,null,2)+'\n');
const args={target:'basic',proposal,repo,baseSha:a,listRefs:()=>[ref(old)],readBlob:()=>blob,
  listPulls:()=>[],checkCommit:()=>assert.fail('unexpected ref reuse')};
const decide=overrides=>findIdenticalProposal({...args,...overrides});

test('an old equal orphan requests rebuild from current main only',()=>{
  const d=decide({});
  assert.deepEqual(d,{action:'rebuild_current',historical:[old],branch:current,blob});
  assert.equal(d.headSha,undefined);
});
test('complete ledger, including existing rows and metadata, drives the blob',()=>{
  assert.equal(decide({proposal:{...proposal,registry:{...proposal.registry,version:2}}}).action,'new_proposal');
  assert.equal(decide({readBlob:()=>a}).action,'new_proposal');
});
test('exact open PR anywhere wins over earlier orphan in either order',()=>{
  for (const refs of [[ref(old),ref(current)],[ref(current),ref(old)]]) {
    const d=decide({listRefs:()=>refs,listPulls:name=>name===current?[pr(name)]:[]});
    assert.equal(d.action,'duplicate_open'); assert.deepEqual(d.prs,[1371]);
  }
});
test('same base orphan verifies parent and single-file commit before retry',()=>{
  let checked=0;
  const d=decide({listRefs:()=>[ref(current)],checkCommit:(...args)=>{
    checked++; assert.deepEqual(args,[b,a,'src/data/basicCareRecommendationApprovals.json',blob]);
  }});
  assert.equal(checked,1); assert.equal(d.action,'retry_pr'); assert.equal(d.headSha,b);
});
test('closed or merged histories never auto-reopen even on deleted current branch',()=>{
  for(const stamp of [null,'2026-12-28T10:00:00Z']){
    const d=decide({listRefs:()=>[],listPulls:n=>[pr(n,'closed',stamp)]});
    assert.equal(d.action,'review_history');assert.equal(d.history[0].merged,!!stamp);
  }
});
test('same name and different blob, malformed or missing reads fail closed',()=>{
  for(const change of [{listRefs:()=>null},{listRefs:()=>[ref(old,'x')]},{listRefs:()=>[ref(old),ref(old)]},
    {listRefs:()=>[ref(current)],readBlob:()=>c},{readBlob:()=>''},{listPulls:()=>null},
    {listPulls:()=>{throw Error('403');}},{proposal:{added:[]}},{target:'wrong'},{baseSha:'123'}]){
    assert.throws(()=>decide(change));
  }
});
test('wrong owner, wrong base, moved head and incomplete PR states stop recovery',()=>{
  for(const change of [{head:{...pr(old).head,repo:{full_name:'fork/repo'}}},
    {base:{...pr(old).base,ref:'develop'}},{head:{...pr(old).head,sha:c}},
    {state:'unknown'},{merged_at:undefined},{number:null}]){
    assert.throws(()=>decide({listPulls:()=>[{...pr(old),...change}]}));
  }
});
test('strict uses a different file, hash, prefix and parser',()=>{
  const d=decide({target:'strict',proposal:{added:[row],approvals:[row]},
    listRefs:()=>[ref(old),ref(old+'-manual'),ref('automation/qualification-123456abcdef')],
    readBlob:(head,file)=>{assert.equal(file,'src/data/catalogRecommendationApprovals.json');return b;}});
  assert.equal(d.branch,'automation/qualification-aaaaaaaaaaaa');
  assert.equal(d.blob,blobId(JSON.stringify([row],null,2)+'\n'));
});
test('API reads every exact-head PR page and rejects incomplete pages',()=>{
  const client=github(repo,(cmd,args)=>{
    assert.equal(cmd,'gh'); assert.ok(args.includes('--paginate'));
    assert.ok(args[1].includes('state=all')); assert.ok(args[1].includes(encodeURIComponent('woo36511-cpu:'+old)));
    return '[]\n'+JSON.stringify([pr(old)]);
  });
  assert.deepEqual(client.listPulls(old),[pr(old)]);
  for(const invalid of ['','{}','[]\nnull','[]\n[']) assert.throws(()=>github(repo,()=>invalid).listPulls(old));
});
test('commit integrity rejects extra files, wrong parent, merge commits or different ledger',()=>{
  const file='x', valid={sha:b,parents:[{sha:a}],files:[{filename:file,status:'modified',sha:blob}]};
  const check=patch=>github(repo,()=>JSON.stringify({...valid,...patch})).checkCommit(b,a,file,blob);
  check({});
  for(const patch of [{sha:c},{parents:[{sha:c}]},{parents:[{sha:a},{sha:c}]},{files:[...valid.files,{}]},
    {files:[{...valid.files[0],sha:c}]}])assert.throws(()=>check(patch));
});
