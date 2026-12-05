import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './evaluate.mjs';
import { reconcileBatches } from './reconcileBatches.mjs';
const id='lookup:test:1', id2='lookup:test:2';
const f={name:'test cream',category:'moisturizer',volume:'50ml',sourceUrl:'https://example.com/1',checkedAt:'2026-12-04',ingredients:['정제수','글리세린']};
const formulas={[id]:f,[id2]:{...f,sourceUrl:'https://example.com/2'}};
const listings={products:Object.entries(formulas).map(([id,f])=>({id,name:f.name,category:f.category,volume:f.volume,officialUrl:f.sourceUrl}))};
const row=k=>({lookupId:k,formulaHash:fingerprint(formulas[k]),facts:{},observations:{sourceUrl:formulas[k].sourceUrl,checkedAt:'2026-12-04'}});
const batch=(name,rows)=>({name,rows});
const go=(batches,main={})=>reconcileBatches({main,batches,formulas,listings});
test('independent additions and identical duplicates are deterministic and idempotent',()=>{
 const b=[batch('b',{[id2]:row(id2),[id]:row(id)}),batch('a',{[id]:row(id)})];
 const r=go(b);assert.deepEqual(r.added,[id,id2]);assert.equal(r.blocked.length,0);
 assert.deepEqual(go([...b].reverse()).evidence,r.evidence);
 const again=go(b,r.evidence);assert.equal(again.added.length,0);assert.equal(again.skipped.length,2);assert.deepEqual(again.evidence,r.evidence);
});
test('two different variants block only that ID regardless of input order',()=>{
 const b=[batch('a',{[id]:row(id),[id2]:row(id2)}),batch('b',{[id]:{...row(id),observations:{...row(id).observations,note:'different'}}})];
 for(const batches of [b,[...b].reverse()]) {const r=go(batches);assert.deepEqual(r.added,[id2]);assert.equal(r.blocked[0].id,id);assert.equal(r.evidence[id],undefined);}
});
test('stale formula and existing differing evidence are never overwritten',()=>{
 const old=row(id);const main={[id]:old};const copy=structuredClone(main);
 const r=go([batch('a',{[id]:{...old,formulaHash:'0'.repeat(64)},[id2]:row(id2)})],main);
 assert.equal(r.blocked[0].id,id);assert.deepEqual(r.added,[id2]);assert.deepEqual(r.evidence[id],old);assert.deepEqual(main,copy);
 const r2=go([batch('b',{[id]:{...old,observations:{...old.observations,note:'new'}}})],main);
 assert.equal(r2.blocked.length,1);assert.deepEqual(r2.evidence,main);
});
test('invalid input and unknown ID fail closed',()=>{
 assert.throws(()=>go([batch('bad',[])]));
 assert.equal(go([batch('bad',{'lookup:test:999':row(id)})]).blocked.length,1);
});

test('20261205 sunscreen batch: real catalog, formula hashes, gap reduction, no approval and idempotency', async () => {
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {evaluateBatch}=await import('./evaluate.mjs');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [main,formulas,listings,approvals,rows]=await Promise.all([
  read('../../src/data/catalogQualificationEvidence.json'),read('../../src/data/verifiedRoutineFormulas.json'),
  read('../../src/data/routineLookupExpansion.json'),read('../../src/data/catalogRecommendationApprovals.json'),
  read('./evidence-batches/20261205-0051-sun.json')
 ]);
 const ids=['lookup:etude:47271','lookup:logicallyskin:48','lookup:numbuzin:25'];
 assert.deepEqual(Object.keys(rows).sort(),ids);
 assert.equal(Object.values(rows).reduce((n,r)=>n+Object.keys(r.facts).length,0),10);
 const snapshot=structuredClone({main,formulas,listings,approvals,rows});
 const args={main,formulas,listings,batches:[{name:'20261205-0051-sun',rows}]};
 const r=reconcileBatches(args);
 assert.deepEqual(r.blocked,[]);assert.deepEqual(r.added,ids);assert.equal(r.approvalEffect,'none');
 assert.equal(Object.keys(r.evidence).length,Object.keys(main).length+3);
 for(const [id,row] of Object.entries(main))assert.deepEqual(r.evidence[id],row);
 for(const id of ids)assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));
 const again=reconcileBatches({...args,main:r.evidence});assert.deepEqual(again.added,[]);assert.equal(again.skipped.length,3);assert.deepEqual(again.blocked,[]);assert.deepEqual(again.evidence,r.evidence);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(r.evidence);
 assert.equal(before.length,after.length);
 const old=new Map(before.map(x=>[x.lookupId,x]));
 for(const x of after){
  if(!ids.includes(x.lookupId)){assert.deepEqual(x,old.get(x.lookupId));continue;}
  assert.equal(old.get(x.lookupId).status,'hold');assert.equal(x.status,'hold');assert.equal(x.draft,undefined);
  assert.equal(x.estimates.sensitivitySafe,false);assert.equal(x.estimates.hydrationLevel,null);
  assert.ok(x.gaps.includes('texture_fit_unconfirmed'));assert.ok(x.gaps.includes('tolerability_review_incomplete'));
  assert.ok(!x.gaps.includes('official_spf_pa_unconfirmed'));assert.ok(!x.gaps.includes('official_uv_role_unconfirmed'));assert.ok(!x.gaps.includes('usage_unconfirmed'));
  assert.equal(x.gaps.includes('adult_face_use_unconfirmed'),x.lookupId!=='lookup:numbuzin:25');
  assert.ok(x.gaps.length<old.get(x.lookupId).gaps.length);
 }
 const stale=structuredClone(rows);stale[ids[0]].formulaHash='0'.repeat(64);
 const rejected=reconcileBatches({...args,batches:[{name:'stale',rows:stale}]});
 assert.deepEqual(rejected.added,ids.slice(1));assert.equal(rejected.blocked[0].id,ids[0]);
 assert.deepEqual({main,formulas,listings,approvals,rows},snapshot);
 console.log('SUN_BATCH_VALIDATION '+JSON.stringify({formulas:before.length,unchanged:before.length-3,mainCount:Object.keys(main).length,proposedCount:Object.keys(r.evidence).length,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps}))}));
});
