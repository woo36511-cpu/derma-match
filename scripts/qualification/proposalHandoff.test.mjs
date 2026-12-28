import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProposalHandoff} from './proposalHandoff.mjs';
const baseSha='a'.repeat(40),headSha='b'.repeat(40);
const proposalText=JSON.stringify({added:[{lookupId:'fixture'}],registry:{records:[]}});
const arg={target:'basic',baseSha,headSha,branch:'automation/qualification-basic-'+baseSha.slice(0,12),reason:'new_branch',runId:'1234',proposalText};
test('new and existing proposal are explicit review-only handoffs',()=>{
 for(const reason of ['new_branch','existing_branch']){
  const h=buildProposalHandoff({...arg,reason});
  assert.equal(h.status,'review_required');assert.equal(h.approvalEffect,'none');assert.equal(h.productionEffect,'none');assert.equal(h.candidateCount,1);assert.match(h.proposalSha256,/^[a-f0-9]{64}$/);
 }
});
test('older identical output is a review pointer, not an approved or current branch',()=>{
 const h=buildProposalHandoff({...arg,reason:'identical_previous_output',branch:'automation/qualification-basic-'+'c'.repeat(12)});
 assert.equal(h.baseSha,baseSha);assert.equal(h.reason,'identical_previous_output');
});
test('wrong branch, malformed hash, zero addition, wrong type fail closed',()=>{
 for(const change of [{branch:'main'},{branch:'automation/qualification-basic-'+'c'.repeat(12)},{headSha:'bad'},{target:'strict'},{reason:'approved'},{proposalText:'{"added":[],"registry":{}}'}])assert.throws(()=>buildProposalHandoff({...arg,...change}));
});
test('strict proposals use distinct branch and ledger contract',()=>{
 const h=buildProposalHandoff({...arg,target:'strict',branch:'automation/qualification-'+baseSha.slice(0,12),proposalText:JSON.stringify({added:[{}],approvals:[{}]})});
 assert.equal(h.target,'strict');
});
