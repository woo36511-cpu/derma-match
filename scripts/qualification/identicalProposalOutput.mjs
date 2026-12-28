import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const targets = {
  strict: { prefix: 'automation/qualification-', file: 'src/data/catalogRecommendationApprovals.json', field: 'approvals' },
  basic: { prefix: 'automation/qualification-basic-', file: 'src/data/basicCareRecommendationApprovals.json', field: 'registry' },
};
const hex = /^[a-f0-9]{40}$/;
export function findIdenticalProposal({ target, proposal, listRefs, readBlob, hashBlob }) {
  const cfg = targets[target];
  if (!cfg || !Array.isArray(proposal?.added) || !proposal.added.length || !proposal[cfg.field]) {
    throw new Error('Missing actual nonempty proposal');
  }
  const blob = hashBlob(JSON.stringify(proposal[cfg.field], null, 2) + '\n');
  if (!hex.test(blob)) throw new Error('Invalid proposal Git blob');
  const prefix = 'refs/heads/' + cfg.prefix;
  const refs = listRefs(prefix);
  if (!Array.isArray(refs)) throw new Error('Incomplete proposal ref list');
  for (const ref of refs) {
    if (typeof ref?.ref !== 'string' || !ref.ref.startsWith(prefix)) continue;
    // Only branches created by this workflow's exact SHA-based naming scheme.
    if (!/^[a-f0-9]{12}$/.test(ref.ref.slice(prefix.length))) continue;
    if (!hex.test(ref.object?.sha ?? '')) throw new Error('Incomplete proposal ref SHA');
    const other = readBlob(ref.object.sha, cfg.file);
    if (!hex.test(other)) throw new Error('Incomplete historical proposal blob');
    if (blob === other) return { duplicate: true, ref: ref.ref, blob };
  }
  return { duplicate: false, blob };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [target, proposalPath] = process.argv.slice(2);
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Invalid repository');
  const gh = args => execFileSync('gh', ['api', ...args], {encoding:'utf8', maxBuffer: 16*1024*1024}).trim();
  const result = findIdenticalProposal({
    target, proposal: JSON.parse(readFileSync(proposalPath,'utf8')),
    listRefs: prefix => JSON.parse(gh(['repos/'+repo+'/git/matching-refs/'+prefix.replace(/^refs\//,'')])),
    readBlob: (sha,file) => gh(['--method','GET','repos/'+repo+'/contents/'+file,'-f','ref='+sha,'--jq','.sha']),
    hashBlob: input => execFileSync('git',['hash-object','--stdin'],{input,encoding:'utf8'}).trim(),
  });
  // This is only a duplicate-write guard. Never use the old branch as a
  // current approval, never merge it, and preserve the current plan artifacts.
  console.log(result.duplicate ? result.ref : '');
}
