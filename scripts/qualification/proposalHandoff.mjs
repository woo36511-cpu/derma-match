import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const sha=/^[a-f0-9]{40}$/;
const targets={basic:{prefix:'automation/qualification-basic-',field:'registry'},strict:{prefix:'automation/qualification-',field:'approvals'}};
const reasons=new Set(['new_branch','existing_branch','identical_previous_output']);

// A handoff is a pointer to review material, never evidence of a PR, approval,
// successful runtime deployment, or permission to merge.
export function buildProposalHandoff({target,baseSha,branch,headSha,reason,runId,proposalText}){
 const cfg=targets[target];
 if(!cfg||!sha.test(baseSha)||!sha.test(headSha)||typeof branch!=='string'||!branch.startsWith(cfg.prefix)||!/^[a-f0-9]{12}$/.test(branch.slice(cfg.prefix.length))||!reasons.has(reason)||!/^\d+$/.test(String(runId)))throw Error('Invalid proposal handoff identity');
 if(reason!=='identical_previous_output'&&branch!==cfg.prefix+baseSha.slice(0,12))throw Error('Wrong base-specific branch');
 const proposal=JSON.parse(proposalText);
 if(!Array.isArray(proposal?.added)||!proposal.added.length||!proposal[cfg.field])throw Error('Missing nonempty proposal');
 return {version:1,target,baseSha,branch,headSha,runId:String(runId),reason,candidateCount:proposal.added.length,proposalSha256:createHash('sha256').update(proposalText).digest('hex'),status:'review_required',approvalEffect:'none',productionEffect:'none'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [target,baseSha,branch,headSha,reason,proposalPath,outPath]=process.argv.slice(2);
 const handoff=buildProposalHandoff({target,baseSha,branch,headSha,reason,runId:process.env.GITHUB_RUN_ID,proposalText:readFileSync(proposalPath,'utf8')});
 writeFileSync(outPath,JSON.stringify(handoff,null,2)+'\n');
 console.log(JSON.stringify(handoff));
}
