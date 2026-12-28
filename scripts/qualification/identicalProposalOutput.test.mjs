import test from 'node:test';
import assert from 'node:assert/strict';
import {findIdenticalProposal} from './identicalProposalOutput.mjs';
const a='a'.repeat(40), b='b'.repeat(40);
const old={ref:'refs/heads/automation/qualification-basic-0123456789ab',object:{sha:a}};
const proposal={added:[{lookupId:'x'}],registry:{records:[{lookupId:'x'}]}};
const args={target:'basic',proposal,listRefs:()=>[old],readBlob:()=>b,hashBlob:()=>b};
test('identical complete ledger output prevents duplicate branch only',()=>{
  assert.deepEqual(findIdenticalProposal(args),{duplicate:true,ref:old.ref,blob:b});
});
test('different ledger or unrelated branch does not suppress new proposal',()=>{
  assert.equal(findIdenticalProposal({...args,readBlob:()=>a}).duplicate,false);
  assert.equal(findIdenticalProposal({...args,listRefs:()=>[{...old,ref:old.ref+'-manual'}]}).duplicate,false);
});
test('missing metadata and missing proposal fail closed',()=>{
  assert.throws(()=>findIdenticalProposal({...args,readBlob:()=>''}));
  assert.throws(()=>findIdenticalProposal({...args,listRefs:()=>null}));
  assert.throws(()=>findIdenticalProposal({...args,proposal:{added:[]}}));
});
test('hash includes complete output, and strict and basic namespaces are distinct',()=>{
  const result=findIdenticalProposal({...args,target:'strict',proposal:{added:[{lookupId:'x'}],approvals:[{lookupId:'x'}]},hashBlob:input=>{assert.equal(input,'[\n  {\n    "lookupId": "x"\n  }\n]\n');return b;},readBlob:()=>{throw Error('wrong namespace');}});
  assert.equal(result.duplicate,false);
});
