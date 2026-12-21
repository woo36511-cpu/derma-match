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
