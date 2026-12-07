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

test('same ID and hash accumulate independent reviewed facts without changing sources',()=>{
 const old=row(id);
 const fact=(value)=>({value,quote:'official description',sourceUrl:f.sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-07'});
 const role={...old,facts:{role:fact('hydration')}};
 const face={...old,facts:{facialUse:fact('face')}};
 const main={[id]:old};
 const batches=[batch('role',{[id]:role}),batch('face',{[id]:face})];
 const r=go(batches,main);
 assert.deepEqual(r.added,[]);assert.deepEqual(r.updated,[id]);assert.equal(r.addedFacts.length,2);assert.deepEqual(r.blocked,[]);
 assert.deepEqual(r.evidence[id].facts,{facialUse:face.facts.facialUse,role:role.facts.role});
 assert.deepEqual(r.evidence[id].observations,old.observations);assert.deepEqual(main[id],old);
 assert.deepEqual(go([...batches].reverse(),main),r);
 const again=go(batches,r.evidence);assert.deepEqual(again.updated,[]);assert.deepEqual(again.evidence,r.evidence);
 const wrong=structuredClone(role);wrong.facts.role.value='cleansing';
 const conflict=go([...batches,batch('wrong',{[id]:wrong,[id2]:row(id2)})],main);
 assert.deepEqual(conflict.updated,[]);assert.deepEqual(conflict.added,[id2]);assert.match(conflict.blocked[0].reason,/fact_value_conflict/);
 const provenance=structuredClone(role);provenance.facts.role.checkedAt='2026-12-08';
 const other=go([batch('other',{[id]:provenance})],r.evidence);
 assert.match(other.blocked[0].reason,/same_value_different_provenance/);assert.deepEqual(other.evidence,r.evidence);
 const stale=structuredClone(role);stale.formulaHash='0'.repeat(64);
 assert.match(go([batch('stale',{[id]:stale})],main).blocked[0].reason,/formula hash/);
 const retailer=structuredClone(role);retailer.facts.role.sourceUrl='https://retailer.example/1';
 assert.match(go([batch('retailer',{[id]:retailer})],main).blocked[0].reason,/invalid fact/);
});
test('explicit amendment manifest permits only additive facts',async()=>{
 const {extractAdditions}=await import('./mergeEvidence.mjs');
 const old=row(id),next={...old,facts:{role:{value:'hydration'}}};
 assert.deepEqual(extractAdditions({[id]:old},{[id]:next},[],{[id]:['role']}),{[id]:next});
 assert.throws(()=>extractAdditions({[id]:old},{[id]:next},[]));
 assert.throws(()=>extractAdditions({[id]:next},{[id]:old},[],{[id]:['role']}));
});
