import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { evaluateBatch, fingerprint } from './evaluate.mjs';
import { reconcileBatches } from './reconcileBatches.mjs';
import { qualificationListings } from './qualificationListings.mjs';
import { auditIndependentEvidenceBranches } from './auditIndependentEvidenceBranches.mjs';

const baseSha='d120db6f513770f42ead25e8959b021b40d70b15';
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const old=name=>JSON.parse(execFileSync('git',['show',baseSha+':src/data/'+name+'.json'],{encoding:'utf8',maxBuffer:64*1024*1024}));
const readData=name=>read('../../src/data/'+name+'.json');
test('three previously reviewed batches are the only additions; actual reconciler and evaluator preserve prior evidence',async()=>{
 // Replay this historical integration against its immutable baseline. Subsequent valid additions and formula quarantines must not invalidate historical equality.
 const [base,expansion,formulas,approvals]=['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals'].map(old);
 const published=await readData('catalogQualificationEvidence');
 const previous=old('catalogQualificationEvidence');
 const listings=qualificationListings(base,expansion);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const paths=['20261205-1450-aestura-lotion-mist.json','20261205-1552-mediheal-teatree.json','20261205-1645-numbuzin-three.json'];
 const batches=await Promise.all(paths.map(async name=>({name,rows:await read('./evidence-batches/'+name)})));
 const ids=batches.flatMap(b=>Object.keys(b.rows)).sort();
 assert.equal(ids.length,7);assert.equal(new Set(ids).size,7);
 for(const b of batches)for(const [id,row] of Object.entries(b.rows)){assert.equal(row.formulaHash,fingerprint(formulas[id]));assert.equal(listings.products.filter(x=>x.id===id).length,1);assert.equal(Object.hasOwn(previous,id),false);}
 const result=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.skipped,[]);assert.deepEqual([...result.added].sort(),ids);assert.deepEqual(Object.keys(result.evidence).sort(),[...Object.keys(previous),...ids].sort());
 for(const [id,row] of Object.entries(result.evidence)){
  const current=published[id];
  assert.ok(current,'missing historical evidence '+id);
  const {facts:oldFacts,...oldMeta}=row,{facts:newFacts,...newMeta}=current;
  assert.deepEqual(newMeta,oldMeta,'historical metadata changed '+id);
  for(const [key,value] of Object.entries(oldFacts)){
   assert.ok(Object.hasOwn(newFacts,key),'historical fact missing '+id+':'+key);
   assert.deepEqual(newFacts[key],value,'historical fact changed '+id+':'+key);
  }
 }
 const repeat=reconcileBatches({main:result.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.evidence,result.evidence);

 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(previous),after=evaluate(result.evidence),targets=new Set(ids);
 assert.deepEqual(before.filter(r=>!targets.has(r.lookupId)),after.filter(r=>!targets.has(r.lookupId)));
 const selected=after.filter(r=>targets.has(r.lookupId));assert.equal(selected.length,7);
 for(const row of selected)assert.equal(row.status,'hold');
 const counts=after.reduce((o,r)=>(o[r.status]=(o[r.status]??0)+1,o),{});
 console.log('THREE_REVIEWED_BATCHES '+JSON.stringify({baseSha,mainCount:Object.keys(previous).length,proposedCount:Object.keys(result.evidence).length,added:ids,facts:batches.flatMap(b=>Object.values(b.rows)).reduce((n,r)=>n+Object.keys(r.facts).length,0),counts,targets:selected.map(({lookupId,status,gaps})=>({lookupId,status,gaps}))}));
});

test('DEC20 serial integration: full remote branch-tip audit before any merge',()=>{
 if(process.env.GITHUB_HEAD_REF!=='qualification/serial-five-20261220-1250')return;
 const currentMain=execFileSync('git',['rev-parse','refs/remotes/origin/main'],{encoding:'utf8'}).trim();
 const expectedIds=['listed:48fec4b00a814fc5ba2ccaeb','listed:57daec9546af07d9ff8a2ec3','listed:70b05d484274b6a91e8a767e','listed:a44014cb994fe52571fc8b96','listed:ec8b7dcd48c6f522263a33f1'];
 const report=auditIndependentEvidenceBranches({base:currentMain,expectedIds});
 console.log('DEC20_BRANCH_EVIDENCE_AUDIT '+JSON.stringify(report));
 assert.ok(report.branchTips>0&&report.distinctBlobs>0,'No branch evidence actually audited');
 assert.deepEqual(report.conflicts,[],'Different historical formal records require separate review; never overwrite');
});


test('DEC26 pending historical evidence: exact current-main reconciliation and branch audit, no writes',async()=>{
 if(process.env.GITHUB_HEAD_REF!=='qualification/reuse-pending-evidence-20261226-2250')return;
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const git=(args,options={})=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024,...options}).trim();
 const base=git(['rev-parse','refs/remotes/origin/main']);
 assert.deepEqual(git(['diff','--name-only',base,'HEAD']).split('\n').filter(Boolean).sort(),['.github/workflows/serial-three-batches.yml','scripts/qualification/serialThreeBatches.test.mjs']);
 const remoteMain=()=>git(['ls-remote','--heads','origin','refs/heads/main']).split('\t')[0];
 assert.equal(remoteMain(),base,'Main moved before audit; repeat against new main');
 const readAt=(ref,path)=>JSON.parse(git(['show',ref+':'+path]));
 const data=n=>readAt(base,'src/data/'+n+'.json');
 const manifest=[
  [1019,'b9fdedc2e27aac6f400175ce7009aefee23d3d6b','embryolisse-yunjac-20261216-0450.json',['listed:4891e935ee1b0dc4a3b8f412','listed:be836a474b392cb7c5243294']],
  [1027,'a0c76a6b30d417c1801a4ba78fddb123f4be24f9','ofbase-four-slot-20261216-0750.json',['listed:0ba6c22284a968c2e019835b']],
  [1006,'01685b8a2b8d5e0b427e6199f7878b0cbf61d72e','neogen527-goodal3284-graymelin234-20261215-2250.json',['listed:ea5daaa1fd348fceae4779f8']],
  [1133,'56be971a7ebc4a60801d99568499555990f7638f','anua297-20261220-1750.json',['lookup:anua:297']]
 ];
 const main=data('catalogQualificationEvidence'),formulas=data('verifiedRoutineFormulas'),approvals=data('catalogRecommendationApprovals'),alternate=data('basicCareAlternateEvidence'),basic=data('basicCareRecommendationApprovals');
 const listings=qualificationListings(data('routineLookupProducts'),data('routineLookupExpansion'),data('retailRoutineLookup'),data('listedFormulaSources'));
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const seen=new Set([...approvals,...basic.records].map(r=>r.lookupId)),excluded=[],batches=[];
 for(const [pr,sha,name,ids] of manifest){
  try{git(['cat-file','-e',sha+'^{commit}']);}catch{git(['fetch','--no-tags','origin',sha]);}
  const original=readAt(sha,'scripts/qualification/evidence-batches/'+name),rows={};
  for(const id of ids){
   const row=original[id],f=formulas[id];assert.ok(row,'Missing pinned historical record '+id);
   const reason=!f?'missing_current_formula':seen.has(id)?'existing_approval':Object.hasOwn(main,id)?'existing_shared_evidence':Object.hasOwn(alternate,id)?'existing_alternate_evidence':row.formulaHash!==fingerprint(f)?'stale_formula_hash':row.observations?.sourceUrl!==f.sourceUrl?'source_identity_mismatch':null;
   if(reason){excluded.push({pr,id,reason});continue;}
   rows[id]=row;
  }
  if(Object.keys(rows).length)batches.push({name:'PR'+pr+'/'+name,rows});
 }
 const snapshot=structuredClone({main,formulas,approvals,alternate,basic,batches});
 const result=reconcileBatches({main,batches,formulas,listings});
 assert.equal(result.approvalEffect,'none');assert.deepEqual(result.updated,[]);
 for(const [id,row] of Object.entries(main))assert.deepEqual(result.evidence[id],row);
 const repeat=reconcileBatches({main:result.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,result.evidence);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,alternateEvidenceById:alternate,scopeCheck});
 const before=run(main),after=run(result.evidence),targets=new Set(result.added);
 assert.deepEqual(after.filter(r=>!targets.has(r.lookupId)),before.filter(r=>!targets.has(r.lookupId)));
 const outcomes=result.added.map(id=>{
  const b=before.find(r=>r.lookupId===id),a=after.find(r=>r.lookupId===id);assert.ok(a&&b);
  return {id,name:formulas[id].name,category:formulas[id].category,formulaHash:fingerprint(formulas[id]),fields:Object.keys(result.evidence[id].facts),before:{status:b.status,gaps:b.gaps},after:{status:a.status,gaps:a.gaps}};
 });
 console.log('DEC26_REUSE_RECONCILE '+JSON.stringify({base,verified:Object.keys(formulas).length,existingEvidence:Object.keys(main).length,basicCount:basic.records.length,strictCount:approvals.length,excluded,blocked:result.blocked.map(({id,reason})=>({id,reason})),skipped:result.skipped,accepted:outcomes,approvalEffect:'none'}));
 if(result.added.length){
  const temp=mkdtempSync(join(tmpdir(),'qualification-reuse-audit-'));
  try{
   // Unreferenced local object only; no shared JSON or remote ref modification.
   const env={...process.env,GIT_INDEX_FILE:join(temp,'index'),GIT_AUTHOR_NAME:'Qualification audit',GIT_AUTHOR_EMAIL:'qualification-audit@example.invalid',GIT_COMMITTER_NAME:'Qualification audit',GIT_COMMITTER_EMAIL:'qualification-audit@example.invalid'};
   git(['read-tree',base],{env});
   const blob=git(['hash-object','-w','--stdin'],{env,input:JSON.stringify(result.evidence,null,2)+'\n'});
   git(['update-index','--cacheinfo','100644,'+blob+',src/data/catalogQualificationEvidence.json'],{env});
   const tree=git(['write-tree'],{env});
   const proposed=git(['commit-tree',tree,'-p',base,'-m','Local ephemeral reuse audit only'],{env});
   const audit=auditIndependentEvidenceBranches({base,proposed,expectedIds:result.added});
   assert.ok(audit.branchTips>0&&audit.distinctBlobs>0);
   const conflictIds=new Set(audit.conflicts.map(x=>x.id));
   const clear=outcomes.filter(x=>!conflictIds.has(x.id));
   console.log('DEC26_REUSE_HISTORY '+JSON.stringify({base,branchTips:audit.branchTips,distinctBlobs:audit.distinctBlobs,matches:audit.matches.length,conflicts:audit.conflicts,clear,approvalEffect:'none'}));
   // Only clear IDs are candidates for later serial integration; conflicting
   // rows remain isolated and may not be overwritten, even if this test passes.
  }finally{rmSync(temp,{recursive:true,force:true});}
 }
 assert.deepEqual({main,formulas,approvals,alternate,basic,batches},snapshot);
 // Read-only enumeration of ALL open PRs, using two stable snapshots and
 // local git merge-base diffs instead of one REST /files request per PR.
 const token=process.env.QUALIFICATION_PR_READ_TOKEN;
 assert.ok(token,'Read-only PR audit token missing; do not integrate');
 const repo=process.env.GITHUB_REPOSITORY;
 assert.equal(repo,'woo36511-cpu/derma-match');
 const openPRs=async()=>{
  const rows=[];
  for(let page=1;page<=100;page++){
   const url='https://api.github.com/repos/'+repo+'/pulls?state=open&per_page=100&page='+page;
   const response=await fetch(url,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(30000)});
   assert.ok(response.ok,'Open PR audit HTTP '+response.status+' at page '+page);
   const data=await response.json();assert.ok(Array.isArray(data));
   for(const p of data){
    assert.ok(Number.isInteger(p.number)&&/^[a-f0-9]{40}$/.test(p.head.sha)&&/^[a-f0-9]{40}$/.test(p.base.sha),'Invalid PR snapshot');
    rows.push({number:p.number,head:p.head.sha,base:p.base.sha});
   }
   if(data.length<100){assert.equal(new Set(rows.map(p=>p.number)).size,rows.length,'Open PR pagination changed');return rows.sort((a,b)=>a.number-b.number);}
  }
  assert.fail('Open PR pagination limit reached');
 };
 const prs=await openPRs(),sharedWriters=[];
 const shared='src/data/catalogQualificationEvidence.json';
 for(const p of prs){
  for(const sha of [p.head,p.base]){
   try{git(['cat-file','-e',sha+'^{commit}']);}catch{git(['fetch','--no-tags','origin',sha]);}
   assert.equal(git(['rev-parse',sha+'^{commit}']),sha);
  }
  const changed=git(['diff','--no-renames','--name-only',p.base+'...'+p.head,'--',shared]);
  if(changed.split('\n').includes(shared))sharedWriters.push(p.number);
 }
 assert.deepEqual(await openPRs(),prs,'Open PR heads/bases changed during audit; repeat');
 console.log('DEC26_OPEN_SHARED_WRITERS '+JSON.stringify({base,openPRCount:prs.length,sharedWriters,scope:shared,approvalEffect:'none'}));
 // A shared writer is a real serial-integration gate, not a reason to
 // discard independently collected records or rewrite any existing PR.
 assert.deepEqual(sharedWriters,[],'Open shared-evidence writer exists; keep independent records only');
 assert.equal(remoteMain(),base,'Main moved during audit; repeat before shared integration');
});
