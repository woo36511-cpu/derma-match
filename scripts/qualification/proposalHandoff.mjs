import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registryPaths } from './approvalIsolation.mjs';
import { selectProposal, digest } from './proposalEligibility.mjs';
import { findIdenticalProposal, sha } from './identicalProposalOutput.mjs';

export const run = (cmd,args,input) => execFileSync(cmd,args,{input,encoding:'utf8',maxBuffer:32*1024*1024}).trim();
export const read = path => JSON.parse(readFileSync(path,'utf8'));
export const repository = 'woo36511-cpu/derma-match';
export function github(repo, exec = run) {
  if (repo !== repository) throw Error('Unexpected repository');
  const api = (path,...args) => JSON.parse(exec('gh',['api','repos/'+repo+'/'+path,...args]));
  function all(path) {
    const lines = exec('gh',['api','repos/'+repo+'/'+path,'--paginate','--jq','@json']);
    const pages = lines.split('\n').map(line => JSON.parse(line));
    if (!Array.isArray(pages) || !pages.length || !pages.every(Array.isArray)) throw Error('Missing API page');
    return pages.flat();
  }
  return {
    api,
    main: () => api('git/ref/heads/main').object.sha,
    listRefs: prefix => all('git/matching-refs/'+prefix.slice(5)),
    readBlob: (head,file) => exec('gh',['api','repos/'+repo+'/contents/'+file+'?ref='+head,'--jq','.sha']),
    listPulls: name => all('pulls?state=all&per_page=100&head='+encodeURIComponent(repo.split('/')[0]+':'+name)),
    checkCommit(head,base,file,blob) {
      const c = api('commits/'+head);
      if (c.sha !== head || c.parents?.length !== 1 || c.parents[0].sha !== base ||
          c.files?.length !== 1 || c.files[0].filename !== file || c.files[0].status !== 'modified' ||
          c.files[0].sha !== blob) throw Error('Unexpected parent or diff');
    },
    open: () => JSON.parse(exec('gh',['pr','list','--repo',repo,'--base','main','--state','open',
      '--limit','1000','--json','number,files,baseRefOid,headRefOid'])),
  };
}

// Reuse the original same-ledger lock and cross-ledger identity checks on a
// disposable copy. A blocked subset remains review-only.
export function isolate(target, selected, prs, stage) {
  const dir = mkdtempSync(join(tmpdir(),'qualification-'));
  try {
    const list = join(dir,'prs.json'), file = join(dir,'proposal.json');
    writeFileSync(list,JSON.stringify(prs));
    writeFileSync(file,JSON.stringify(selected));
    const script = fileURLToPath(new URL('./checkOpenApprovalPRs.mjs',import.meta.url));
    const blockers = run(process.execPath,[script,list,target,file,...(stage ? [stage] : [])]);
    return {blockers,proposal:read(file)};
  } finally { rmSync(dir,{recursive:true,force:true}); }
}

export function prepare({target,baseSha,runId,source,client,stage,preview=false}) {
  if (!Object.hasOwn(registryPaths,target) || !sha(baseSha) || !/^[1-9]\d*$/.test(String(runId))) throw Error('Bad plan identity');
  if (!preview && client.main() !== baseSha) throw Error('main changed; replan');
  const selected = selectProposal(target,JSON.parse(source),read(registryPaths[target]),read('src/data/verifiedRoutineFormulas.json'));
  const meta = {version:2,repository,target,baseSha,runId:String(runId),preview,
    sourceSha256:digest(source),held:selected.held,status:'review_required',approvalEffect:'none',productionEffect:'none'};
  if (!selected.added.length) return {...meta,action:'no_eligible',candidateCount:0};
  const prs = client.open();
  const {proposal,blockers} = isolate(target,selected,prs,stage);
  const decide = () => findIdenticalProposal({...client,target,proposal,repo:repository,baseSha});
  if (blockers) {
    // Only label the lock a duplicate if its exact head and the whole
    // current output agree. Never release a lock on this path.
    if (blockers !== 'all-candidates-overlap') {
      const result = decide();
      if (result.action === 'duplicate_open' && result.prs.some(n=>blockers.split(',').includes(String(n)))) {
        return {...meta,...result,blockers,candidateCount:0};
      }
    }
    return {...meta,action:'blocked',blockers,candidateCount:0};
  }
  const decision = decide();
  if (!preview && client.main() !== baseSha) throw Error('main changed during lookup');
  const active = ['new_proposal','rebuild_current','retry_pr'].includes(decision.action);
  const added = active ? proposal.added : [];
  return {...meta,...decision,candidateCount:added.length,added,proposalSha256:digest(JSON.stringify(proposal))};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [target,path,out,stage] = process.argv.slice(2);
  const {GITHUB_SHA:baseSha,GITHUB_REPOSITORY:repo,GITHUB_RUN_ID:runId,GITHUB_EVENT_NAME:event,GITHUB_REF:ref} = process.env;
  const preview = event === 'pull_request';
  if (!preview && (ref !== 'refs/heads/main' || !['push','schedule','workflow_dispatch'].includes(event))) throw Error('Wrong event');
  if (run('git',['rev-parse','HEAD']) !== baseSha) throw Error('Wrong checkout');
  const result = prepare({target,baseSha,runId,source:readFileSync(path,'utf8'),client:github(repo),stage,preview});
  writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({target,action:result.action,held:result.held.length,count:result.candidateCount,
    blockers:result.blockers,prs:result.prs,preview,approvalEffect:'none'}));
}
