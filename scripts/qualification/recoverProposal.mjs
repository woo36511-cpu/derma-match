// External reviewer only. No write credentials in Actions. No merge or deploy.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as same } from 'node:util';
import { registryPaths } from './approvalIsolation.mjs';
import { ledgerText } from './proposalEligibility.mjs';
import { blobId, sha } from './identicalProposalOutput.mjs';
import { github, prepare, read, repository, run } from './proposalHandoff.mjs';

export function recover({handoff,refresh,createBranch,createPull,apply=false}) {
  const first = refresh();
  // The previous attempt can have created a ref and then lost permission
  // or the PR response. Accept only the verified same-output transition.
  const {action, historical, ...expected} = handoff;
  const {action:now,headSha:remote,...observed} = first;
  const resumed = ['new_proposal','rebuild_current'].includes(action) &&
    now === 'retry_pr' && sha(remote) && same(expected,observed);
  if (first.preview || first.status !== 'review_required') throw Error('Invalid handoff');
  if (now === 'duplicate_open') return {action:now,created:false,prs:first.prs};
  if (!same(first,handoff) && !resumed) throw Error('Stale or altered handoff');
  if (!['new_proposal','rebuild_current','retry_pr'].includes(first.action) || !first.candidateCount) {
    return {action:first.action,created:false};
  }
  if (!apply) return {action:first.action,created:false,branch:first.branch};
  let head = first.headSha;
  if (first.action !== 'retry_pr') head = createBranch(first);
  if (!sha(head)) throw Error('Unverified head');
  // Re-run isolation and exact base/one-file verification after creating the
  // ref. No retry of a timed-out POST until the next read of all PR states.
  const last = refresh();
  if (last.action === 'duplicate_open' && last.blob === first.blob) return {action:last.action,created:false};
  if (last.preview || last.action !== 'retry_pr' || last.headSha !== head ||
      last.baseSha !== first.baseSha || last.branch !== first.branch || last.blob !== first.blob ||
      last.proposalSha256 !== first.proposalSha256 || !same(first.added,last.added)) throw Error('Proposal changed');
  const pr = createPull(last);
  if (pr?.state !== 'open' || !Number.isSafeInteger(pr.number) || pr.head?.sha !== head ||
      pr.head.ref !== last.branch || pr.base?.ref !== 'main' || pr.base.sha !== last.baseSha ||
      pr.head.repo?.full_name !== repository || pr.base.repo?.full_name !== repository) {
    throw Error('PR response mismatch; inspect before retry');
  }
  return {action:'review_pr_open',number:pr.number,created:true};
}

function review(target,runId,apply) {
  if (process.env.GITHUB_ACTIONS || !Object.hasOwn(registryPaths,target) || !/^[1-9]\d*$/.test(runId)) throw Error('Invalid external review');
  process.env.GITHUB_REPOSITORY = repository;
  const client = github(repository);
  const baseSha = run('git',['rev-parse','HEAD']);
  const info = client.api('actions/runs/'+runId);
  if (info.id !== Number(runId) || info.repository?.full_name !== repository ||
      info.path !== '.github/workflows/qualification-approval-proposal.yml' ||
      info.head_branch !== 'main' || info.head_sha !== baseSha || info.conclusion !== 'success' ||
      !['push','schedule','workflow_dispatch'].includes(info.event) || client.main() !== baseSha ||
      run('git',['status','--porcelain'])) throw Error('Require successful exact main plan and clean checkout');
  const dir = mkdtempSync(join(tmpdir(),'review-'));
  try {
    const basic = target === 'basic';
    const download = name => run('gh',['run','download',runId,'--repo',repository,'--name',name,'--dir',dir]);
    download(target+'-proposal-handoff');
    download(basic?'basic-care-approval-proposal':'qualification-approval-proposal');
    const handoff = read(join(dir,target+'-proposal-handoff.json'));
    const source = readFileSync(join(dir,basic?'basic-care-proposal.json':'qualification-proposal.json'),'utf8');
    // The 90-day cutoff can pass at the same SHA. Re-run the actual planner.
    const path = join(dir,'fresh.json');
    const key = basic?'BASIC_CARE_PROPOSAL_PATH':'QUALIFICATION_PROPOSAL_PATH';
    const test = basic?'basicCareQualificationProposal':'catalogQualificationProposal';
    run('env',['-u','GH_TOKEN','-u','GITHUB_TOKEN','CI=true',key+'='+path,'npm','test','--','--watchAll=false','--runInBand','--runTestsByPath','src/utils/'+test+'.test.js']);
    const field = basic?'registry':'approvals';
    const fresh = read(path), original = JSON.parse(source);
    if (!same(fresh.added,original.added) || !same(fresh[field],original[field]) ||
        run('git',['status','--porcelain'])) throw Error('Planner changed; replan');
    const post = (route,data) => JSON.parse(run('gh',['api','--method','POST','repos/'+repository+'/'+route,'--input','-'],JSON.stringify(data)));
    return recover({handoff,apply,refresh:()=>prepare({target,baseSha,runId,source,client}),
      createBranch(h) {
        const file = registryPaths[target], old = read(file);
        const content = ledgerText(basic?{...old,records:[...old.records,...h.added]}:[...old,...h.added]);
        if (blobId(content) !== h.blob || client.main() !== baseSha) throw Error('Stale proposal');
        const parent = client.api('git/commits/'+baseSha);
        if (parent.sha !== baseSha || !sha(parent.tree?.sha)) throw Error('Missing base tree');
        const tree = post('git/trees',{base_tree:parent.tree.sha,tree:[{path:file,mode:'100644',type:'blob',content}]});
        if (!sha(tree.sha)) throw Error('Missing proposal tree');
        const commit = post('git/commits',{message:'Propose '+target+' approval review',parents:[baseSha],tree:tree.sha});
        if (!sha(commit.sha) || client.main() !== baseSha) throw Error('Base moved');
        client.checkCommit(commit.sha,baseSha,file,h.blob);
        const ref = 'refs/heads/'+h.branch;
        const created = post('git/refs',{ref,sha:commit.sha});
        if (created.ref !== ref || created.object?.sha !== commit.sha) throw Error('Ref mismatch');
        return commit.sha;
      },
      createPull(h) {
        if (client.listPulls(h.branch).length) throw Error('PR history changed; inspect before retry');
        if (client.api('git/ref/heads/'+h.branch).object.sha !== h.headSha || client.main() !== baseSha) throw Error('Head moved');
        return post('pulls',{base:'main',head:h.branch,title:'Review '+target+' recommendation proposal',
          body:'Append-only proposal from run '+runId+' at '+baseSha+'. Individual review, CI and publication gates still required. No automatic approval or deployment.'});
      }});
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [target,runId,flag] = process.argv.slice(2);
  console.log(JSON.stringify(review(target,runId,flag === '--create-review-pr')));
}
