import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { evaluateBatch, fingerprint } from './evaluate.mjs';
import { reconcileBatches } from './reconcileBatches.mjs';
import { qualificationListings } from './qualificationListings.mjs';

const baseSha='84f7e289101f598db579eeae0ca717a2e8e8ab47';
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const old=name=>JSON.parse(execFileSync('git',['show',baseSha+':src/data/'+name+'.json'],{encoding:'utf8',maxBuffer:64*1024*1024}));
const readData=name=>read('../../src/data/'+name+'.json');
test('three previously reviewed batches are the only additions; actual reconciler and evaluator preserve prior evidence',async()=>{
 const [base,expansion,formulas,approvals,published]=await Promise.all(['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence'].map(readData));
 const previous=old('catalogQualificationEvidence');
 const listings=qualificationListings(base,expansion);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const paths=['20261205-1450-aestura-lotion-mist.json','20261205-1552-mediheal-teatree.json','20261205-1645-numbuzin-three.json'];
 const batches=await Promise.all(paths.map(async name=>({name,rows:await read('./evidence-batches/'+name)})));
 const ids=batches.flatMap(b=>Object.keys(b.rows)).sort();
 assert.equal(ids.length,7);assert.equal(new Set(ids).size,7);
 for(const b of batches)for(const [id,row] of Object.entries(b.rows)){assert.equal(row.formulaHash,fingerprint(formulas[id]));assert.equal(listings.products.filter(x=>x.id===id).length,1);assert.equal(Object.hasOwn(previous,id),false);}
 const result=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.skipped,[]);assert.deepEqual([...result.added].sort(),ids);assert.deepEqual(result.evidence,published);
 const repeat=reconcileBatches({main:published,batches,formulas,listings});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual(approvals,old('catalogRecommendationApprovals'));
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(previous),after=evaluate(published),targets=new Set(ids);
 assert.deepEqual(before.filter(r=>!targets.has(r.lookupId)),after.filter(r=>!targets.has(r.lookupId)));
 const selected=after.filter(r=>targets.has(r.lookupId));assert.equal(selected.length,7);
 for(const row of selected)assert.equal(row.status,'hold');
 const counts=after.reduce((o,r)=>(o[r.status]=(o[r.status]??0)+1,o),{});
 console.log('THREE_REVIEWED_BATCHES '+JSON.stringify({baseSha,mainCount:Object.keys(previous).length,proposedCount:Object.keys(published).length,added:ids,facts:batches.flatMap(b=>Object.values(b.rows)).reduce((n,r)=>n+Object.keys(r.facts).length,0),counts,targets:selected.map(({lookupId,status,gaps})=>({lookupId,status,gaps}))}));
});
