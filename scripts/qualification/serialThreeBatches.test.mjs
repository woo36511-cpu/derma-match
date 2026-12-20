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


test('DEC21 five independent batches: read-only reconciliation, all-branch and open-PR audit',async()=>{
 if(process.env.GITHUB_HEAD_REF!=="qualification/audit-four-pending-batches-20261221")return;
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const git=(args,options={})=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024,...options}).trim();
 const base=git(['rev-parse','refs/remotes/origin/main']);
 // The checked-out evaluator must actually correspond to the base being evaluated.
 assert.deepEqual(git(['diff','--name-only',base,'HEAD']).split('\n').filter(Boolean),['.github/workflows/serial-three-batches.yml','scripts/qualification/serialThreeBatches.test.mjs']);
 const readAt=(ref,path)=>JSON.parse(git(['show',ref+':'+path]));
 const data=n=>readAt(base,'src/data/'+n+'.json');
 const manifest=[["legacy-four-20261220-2345.json","b899a424c148cd7880ea6c237febdfc9471dce35"],["torriden136-spf-20261221-0150.json","be21ab9d2130deb3b23a42cb0e6f1d25559f70f6"],["mediheal1758-1759-spf-20261221-0250.json","b941277bb86cf8e1c47a36c6ce91c4da05b269be"],["fation980-spf-20261221-0445.json","323d97f9784f189223461c704210ab1940003d18"],["fation979-spf-20261221-0750.json","ae7ede2f4021d60dcaa0ca7138dfca640fd0bdb1"]];
 const batches=manifest.map(([name,ref])=>({name,rows:readAt(ref,'scripts/qualification/evidence-batches/'+name)}));
 const ids=batches.flatMap(b=>Object.keys(b.rows)).sort();
 assert.deepEqual(ids,["lookup:etude:31573","lookup:etude:31585","lookup:etude:31586","lookup:fation:979","lookup:fation:980","lookup:mediheal:1758","lookup:mediheal:1759","lookup:numbuzin:26","lookup:torriden:136"]);
 assert.equal(new Set(ids).size,9);
 const main=data('catalogQualificationEvidence'),formulas=data('verifiedRoutineFormulas'),approvals=data('catalogRecommendationApprovals'),alternate=data('basicCareAlternateEvidence');
 const listings=qualificationListings(data('routineLookupProducts'),data('routineLookupExpansion'),data('retailRoutineLookup'),data('listedFormulaSources'));
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const inputs={main,batches,formulas,listings};
 const result=reconcileBatches(inputs);
 console.log('DEC21_BATCH_RECONCILIATION '+JSON.stringify({base,verifiedCount:Object.keys(formulas).length,mainCount:Object.keys(main).length,added:result.added,updated:result.updated,skipped:result.skipped,blocked:result.blocked.map(({id,reason})=>({id,reason})),approvalEffect:result.approvalEffect,hashes:batches.flatMap(b=>Object.values(b.rows)).map(r=>({id:r.lookupId,expected:r.formulaHash,actual:formulas[r.lookupId]?fingerprint(formulas[r.lookupId]):null,alternate:!!alternate[r.lookupId]}))}));
 assert.equal(result.approvalEffect,'none');assert.deepEqual(result.updated,[]);
 assert.deepEqual(result.skipped,[]);assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,ids);
 for(const id of ids)assert.equal(Object.hasOwn(alternate,id),false);
 for(const id of Object.keys(main))assert.deepEqual(result.evidence[id],main[id]);
 const repeat=reconcileBatches({...inputs,main:result.evidence});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,result.evidence);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,alternateEvidenceById:alternate,scopeCheck});
 const before=run(main),after=run(result.evidence),targets=new Set(ids);
 assert.deepEqual(after.filter(r=>!targets.has(r.lookupId)),before.filter(r=>!targets.has(r.lookupId)));
 const selected=after.filter(r=>targets.has(r.lookupId));assert.equal(selected.length,ids.length);
 for(const row of selected.filter(r=>approvals.some(a=>a.lookupId===r.lookupId&&a.catalogAudit?.status==='recheck_hold')))assert.equal(row.status,'hold');
 console.log('DEC21_BATCH_ACTUAL_EVALUATION '+JSON.stringify({base,targets:selected.map(({lookupId,status,gaps})=>({lookupId,status,gaps})),proposedCount:Object.keys(result.evidence).length,approvalEffect:'none'}));
 // Create only an unreferenced, local Git object for the existing full-history auditor.
 // No shared JSON, checkout, branch ref or approval file is written or pushed.
 const temp=mkdtempSync(join(tmpdir(),'qualification-audit-'));
 try{
  const env={...process.env,GIT_INDEX_FILE:join(temp,'index'),GIT_AUTHOR_NAME:'Qualification audit',GIT_AUTHOR_EMAIL:'qualification-audit@example.invalid',GIT_COMMITTER_NAME:'Qualification audit',GIT_COMMITTER_EMAIL:'qualification-audit@example.invalid'};
  git(['read-tree',base],{env});
  const blob=git(['hash-object','-w','--stdin'],{env,input:JSON.stringify(result.evidence,null,2)+'\n'});
  git(['update-index','--cacheinfo','100644,'+blob+',src/data/catalogQualificationEvidence.json'],{env});
  const tree=git(['write-tree'],{env});
  const proposed=git(['commit-tree',tree,'-p',base,'-m','Local ephemeral evidence audit only'],{env});
  const report=auditIndependentEvidenceBranches({base,proposed,expectedIds:ids});
  console.log('DEC21_FIVE_BATCH_HISTORY_AUDIT '+JSON.stringify(report));
  assert.ok(report.branchTips>0&&report.distinctBlobs>0);assert.deepEqual(report.conflicts,[]);
  assert.equal(git(['ls-remote','--heads','origin','refs/heads/main']).split('\t')[0],base,'Main moved during audit; do not use stale result');
 }finally{rmSync(temp,{recursive:true,force:true});}
});

test('DEC21 open PR ledger guard: read-only exact changed-file comparison',()=>{
 if(process.env.GITHUB_HEAD_REF!=='qualification/audit-four-pending-batches-20261221')return;
 const git=(args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024}).trim();
 const repo=process.env.GITHUB_REPOSITORY;
 assert.ok(repo&&process.env.GH_TOKEN,'Read-only GitHub token required to audit open PRs');
 const list=()=>JSON.parse(execFileSync('gh',['api','--paginate','--slurp','repos/'+repo+'/pulls?state=open&per_page=100'],{encoding:'utf8',maxBuffer:64*1024*1024})).flat();
 const first=list();
 const main=git(['rev-parse','refs/remotes/origin/main']);
 const files=['src/data/catalogQualificationEvidence.json','src/data/basicCareRecommendationApprovals.json','src/data/catalogRecommendationApprovals.json'];
 const matches=[];
 for(const p of first){
  // Read only Git objects; no branch updates on GitHub. Fetch an exact PR ref locally only if needed.
  for(const [sha,ref] of [[p.head.sha,'refs/pull/'+p.number+'/head'],[p.base.sha,p.base.sha]]){
   try{git(['cat-file','-e',sha+'^{commit}']);}catch{git(['fetch','--no-tags','origin',ref]);git(['cat-file','-e',sha+'^{commit}']);}
  }
  const base=git(['merge-base',p.base.ref==='main'?main:p.base.sha,p.head.sha]);
  const touched=git(['diff','--name-only',base,p.head.sha]).split('\n').filter(f=>files.includes(f));
  if(touched.length)matches.push({number:p.number,head:p.head.sha,base:p.base.ref,files:touched});
 }
 const snapshot=rows=>rows.map(p=>[p.number,p.head.sha,p.base.ref]).sort((a,b)=>a[0]-b[0]);
 const after=list();
 console.log('DEC21_OPEN_LEDGER_AUDIT '+JSON.stringify({main,checked:first.length,matches,stable:JSON.stringify(snapshot(first))===JSON.stringify(snapshot(after))}));
 assert.deepEqual(snapshot(first),snapshot(after),'Open PR list/head changed during audit; repeat before shared write');
 assert.equal(git(['ls-remote','--heads','origin','refs/heads/main']).split('\t')[0],main,'Main moved during open PR audit');
});
