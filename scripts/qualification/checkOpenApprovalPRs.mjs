import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {approvalRegistryBlockers} from './approvalQueue.mjs';
import {registryPaths,changedRegistryRows,changedIdentityRows,isolateApprovalCandidates} from './approvalIsolation.mjs';
const [listPath,target,proposalPath,stagePath]=process.argv.slice(2);
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const prs=read(listPath);
if(!target){
 console.log(approvalRegistryBlockers(prs).join(','));
}else{
 if(!Object.hasOwn(registryPaths,target)||!proposalPath)throw Error('Missing approval target or proposal');
 const registry=read(registryPaths[target]),proposal=read(proposalPath);
 const formulasPath='src/data/verifiedRoutineFormulas.json',formulas=read(formulasPath);
 const identityPaths=[formulasPath,'src/data/catalogQualificationEvidence.json','src/data/basicCareAlternateEvidence.json'];
 const build=added=>target==='strict'?[...registry,...added]:{...registry,records:[...registry.records,...added]};
 const field=target==='strict'?'approvals':'registry';
 if(!Array.isArray(proposal.added)||!proposal.added.length||JSON.stringify(proposal[field])!==JSON.stringify(build(proposal.added)))throw Error('Non-append proposal');
 const repo=process.env.GITHUB_REPOSITORY;
 const gh=(args)=>execFileSync('gh',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
 const readOpposite=(pr,other)=>{
  if(!repo||!/^[0-9a-f]{40}$/u.test(pr.baseRefOid??'')||!/^[0-9a-f]{40}$/u.test(pr.headRefOid??''))throw Error('Incomplete PR snapshot: '+pr.number);
  const base=gh(['api','repos/'+repo+'/compare/'+pr.baseRefOid+'...'+pr.headRefOid,'--jq','.merge_base_commit.sha']);
  const head=pr.headRefOid;
  if(!/^[0-9a-f]{40}$/u.test(base))throw Error('Missing merge base: '+pr.number);
  const snapshot=(path,ref)=>JSON.parse(gh(['api','-H','Accept: application/vnd.github.raw+json','repos/'+repo+'/contents/'+path+'?ref='+ref]));
  const oppositePath=registryPaths[other];
  const changed=changedRegistryRows(snapshot(oppositePath,base),snapshot(oppositePath,head));
  const formulaChanged=pr.files.some(f=>f.path===formulasPath);
  // Basic approvals do not carry ingredient arrays. Resolve historical
  // formulas at the exact side, not from a different prescription in main.
  const needFormula=other==='basic'||formulaChanged;
  const beforeFormula=needFormula?snapshot(formulasPath,base):{},afterFormula=needFormula?snapshot(formulasPath,head):{};
  for(const path of identityPaths){
   if(!pr.files.some(f=>f.path===path))continue;
   const a=path===formulasPath?beforeFormula:snapshot(path,base),b=path===formulasPath?afterFormula:snapshot(path,head);
   changed.push(...changedIdentityRows(a,b));
  }
  return changed.map(({side,row})=>({row,formula:(side==='before'?beforeFormula:afterFormula)[row.lookupId]}));
 };
 const result=isolateApprovalCandidates(prs,{target,added:proposal.added,formulas,readOpposite,stageWhenBlocked:Boolean(stagePath)});
 if(result.excluded.length)console.error('Isolated overlapping candidate IDs: '+JSON.stringify(result.excluded));
 if(result.blockers.length){
  if(stagePath&&result.staged?.length){
   const baseSha=process.env.GITHUB_SHA;
   if(!/^[0-9a-f]{40}$/u.test(baseSha??''))throw Error('Missing exact review snapshot SHA');
   // Staged records are proposal-only, never a substitute for individual review,
   // the current planner, or the single shared-ledger integration gate.
   if(result.staged.some(row=>!(/^[0-9a-f]{64}$/u.test((target==='strict'?row.catalogAudit?.formulaHash:row.formulaHash)??''))))throw Error('Missing proposal formula fingerprint');
   writeFileSync(stagePath,JSON.stringify({kind:'independent_approval_review_only',baseSha,target,approvalEffect:'none',blockedBy:result.blockers,excluded:result.excluded,added:result.staged},null,2)+'\n',{flag:'wx'});
   console.error('Staged non-overlapping review candidates without registry writes: '+result.staged.length);
  }
  console.log(result.blockers.join(','));
 }
 else if(!result.eligible.length)console.log('all-candidates-overlap');
 else if(result.eligible.length!==proposal.added.length){
  writeFileSync(proposalPath,JSON.stringify({...proposal,added:result.eligible,[field]:build(result.eligible)},null,2)+'\n');
  console.error('Kept independently eligible candidates: '+result.eligible.length);
 }
}
