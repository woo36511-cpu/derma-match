import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { evaluateBatch, fingerprint } from './evaluate.mjs';
import { reconcileBatches } from './reconcileBatches.mjs';
import { mergeEvidence } from './mergeEvidence.mjs';
import { qualificationListings } from './qualificationListings.mjs';

const baseSha='cd3880ae25a3ccac4b1ab0fa7e3746e1eea6c196';
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const old=name=>JSON.parse(execFileSync('git',['show',baseSha+':src/data/'+name+'.json'],{encoding:'utf8',maxBuffer:64*1024*1024}));
const readData=name=>read('../../src/data/'+name+'.json');
test('historical Manyo batch remains intact; later evidence and formula rechecks do not invalidate historical test',async()=>{
 const [base,expansion,formulas,approvals,published,archive]=await Promise.all(['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','formulaRecheckArchive'].map(readData));
 const historical=old('catalogQualificationEvidence'), originalFormulas=old('verifiedRoutineFormulas');
 const listings=qualificationListings(base,expansion);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const batch=await read('./evidence-batches/20261205-2245-manyo-cream-cleanser.json');
 const ids=['lookup:manyo:1651','lookup:manyo:1867'];
 assert.deepEqual(Object.keys(batch).sort(),ids);
 const snapshot=JSON.stringify({published,formulas,approvals,archive,listings,batch});
 for(const [id,row] of Object.entries(historical)){
  const current=published[id];
  assert.ok(current,'missing historical evidence '+id);
  const {facts:oldFacts,...oldMeta}=row,{facts:newFacts,...newMeta}=current;
  assert.deepEqual(newMeta,oldMeta,'historical metadata changed '+id);
  for(const [key,value] of Object.entries(oldFacts)){
   assert.ok(Object.hasOwn(newFacts,key),'historical fact missing '+id+':'+key);
   assert.deepEqual(newFacts[key],value,'historical fact changed '+id+':'+key);
  }
 }
 const active=[],inactive=[];
 for(const id of ids){
  const row=batch[id];
  assert.equal(Object.hasOwn(historical,id),false);
  assert.equal(row.formulaHash,fingerprint(originalFormulas[id]));
  const {facts:oldFacts,...oldMeta}=row,{facts:currentFacts,...currentMeta}=published[id];
  assert.deepEqual(currentMeta,oldMeta);
  for(const [key,value] of Object.entries(oldFacts))assert.deepEqual(currentFacts[key],value,'historical fact changed '+id+':'+key);
  if(formulas[id]&&fingerprint(formulas[id])===row.formulaHash){
   assert.equal(listings.products.filter(p=>p.id===id).length,1);
   active.push(id);
  }else{
   const saved=archive.products[id];
   assert.ok(saved&&saved.eligibility==='review_only');
   assert.ok(Object.values(saved.versions).some(v=>v.previousVerified&&fingerprint(v.previousVerified)===row.formulaHash));
   inactive.push(id);
  }
 }
 const baseline=Object.fromEntries(Object.entries(published).filter(([id])=>!active.includes(id)));
 const batches=[{name:'manyo',rows:batch}];
 const result=reconcileBatches({main:baseline,batches,formulas,listings});
 assert.deepEqual(result.added,active);assert.deepEqual(result.blocked.map(x=>x.id),inactive);assert.deepEqual(result.skipped,[]);
 const expectedHistorical=structuredClone(published);
 for(const id of active)expectedHistorical[id].facts=Object.fromEntries(Object.keys(batch[id].facts).map(k=>[k,published[id].facts[k]]));
 assert.deepEqual(result.evidence,expectedHistorical);
 assert.equal(result.approvalEffect,'none');
 for(const id of inactive)assert.throws(()=>mergeEvidence({main:{},batches:[{[id]:batch[id]}],formulas,listings,fingerprint}),/missing or inactive domestic identity|stale or invalid formula hash/);
 const repeat=reconcileBatches({main:published,batches,formulas,listings});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked.map(x=>x.id),inactive);assert.deepEqual(repeat.skipped.map(x=>x.id),active);assert.deepEqual(repeat.evidence,published);
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(baseline),after=evaluate(published),targets=new Set(active);
 assert.deepEqual(before.filter(r=>!targets.has(r.lookupId)),after.filter(r=>!targets.has(r.lookupId)));
 for(const id of active){const row=after.find(x=>x.lookupId===id);assert.ok(row);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);}
 for(const id of inactive)if(!formulas[id])assert.equal(after.find(x=>x.lookupId===id),undefined);
 assert.equal(JSON.stringify({published,formulas,approvals,archive,listings,batch}),snapshot);
 console.log('MANYO_HISTORICAL_RECHECK '+JSON.stringify({baseSha,mainCount:Object.keys(published).length,active,inactive,approvalEffect:'none'}));
});
