import { execFileSync } from 'node:child_process';
import { registryPaths } from './approvalIsolation.mjs';
import { ledgerText } from './proposalEligibility.mjs';

export const sha = x => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x);
export const prefixFor = target => target === 'basic' ? 'automation/qualification-basic-' : 'automation/qualification-';
export const blobId = input => execFileSync('git',['hash-object','--stdin'],{input,encoding:'utf8'}).trim();

export function findIdenticalProposal({target, proposal, repo, baseSha, listRefs, readBlob, listPulls, checkCommit}) {
  const ledger = target === 'basic' ? proposal?.registry : proposal?.approvals;
  if (!Object.hasOwn(registryPaths,target) || !Array.isArray(proposal?.added) || !proposal.added.length ||
      !ledger || !sha(baseSha) || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error('Invalid proposal snapshot');
  const blob = blobId(ledgerText(ledger));
  const prefix = prefixFor(target);
  const branch = prefix + baseSha.slice(0,12);
  const refs = listRefs('refs/heads/' + prefix);
  if (!Array.isArray(refs)) throw Error('Incomplete ref list');
  const seen = new Set(), matches = [];
  for (const entry of refs) {
    if (!entry?.ref?.startsWith('refs/heads/')) throw Error('Malformed branch');
    const name = entry.ref.slice('refs/heads/'.length);
    if (!name.startsWith(prefix) || !/^[a-f0-9]{12}$/.test(name.slice(prefix.length))) continue;
    if (seen.has(name) || !sha(entry.object?.sha) || entry.object.type !== 'commit') throw Error('Incomplete ref');
    seen.add(name);
    const head = entry.object.sha;
    const other = readBlob(head, registryPaths[target]);
    if (!sha(other)) throw Error('Incomplete ledger');
    if (other === blob) matches.push({name,head});
    else if (name === branch) throw Error('Current proposal branch has different content');
  }
  // Inspect every match. An orphan must not mask a later open PR.
  const current = matches.find(m => m.name === branch);
  const open = [], closed = [];
  // Check the current name even after a branch deletion.
  if (!current) matches.push({name:branch,head:null});
  for (const {name,head} of matches) {
    const prs = listPulls(name);
    if (!Array.isArray(prs)) throw Error('Incomplete PR list');
    for (const pr of prs) {
      if (!Number.isSafeInteger(pr?.number) || pr.number < 1 || pr.head?.ref !== name ||
          pr.head.repo?.full_name !== repo || pr.base?.repo?.full_name !== repo ||
          pr.base.ref !== 'main' || !sha(pr.head.sha) || !['open','closed'].includes(pr.state) ||
          !(pr.merged_at === null || (typeof pr.merged_at === 'string' && Number.isFinite(Date.parse(pr.merged_at))))) throw Error('Unverified PR');
      if (pr.state === 'open') {
        if (pr.merged_at !== null || pr.head.sha !== head) throw Error('PR head changed');
        open.push(pr.number);
      } else closed.push({number:pr.number, merged:pr.merged_at !== null});
    }
  }
  const common = {blob,branch};
  if (open.length) return {...common,action:'duplicate_open',prs:open.sort((a,b)=>a-b)};
  // A rejection, a merge followed by a revert, or an ambiguous history
  // requires reconciliation. Neither proves current eligibility.
  if (closed.length) return {...common,action:'review_history',history:closed};
  if (current) {
    checkCommit(current.head, baseSha, registryPaths[target], blob);
    return {...common,action:'retry_pr',headSha:current.head};
  }
  const historical = matches.filter(m => m.head).map(m => m.name).sort();
  return {...common,action:historical.length ? 'rebuild_current' : 'new_proposal',historical};
}
