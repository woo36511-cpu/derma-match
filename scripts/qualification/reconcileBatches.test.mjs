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

// Shadow-only research regression suite; no production integration.
import './tieredEvidencePilot.test.mjs';

import './alternativeEvidencePilot.test.mjs';
