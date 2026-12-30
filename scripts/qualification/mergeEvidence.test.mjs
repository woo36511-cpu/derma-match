import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fingerprint,evaluateBatch } from './evaluate.mjs';
import { extractAdditions, mergeEvidence } from './mergeEvidence.mjs';
const ids=['lookup:abib:558','lookup:bioderma:1204','lookup:bioderma:1463'];
const [a,b,c]=ids;
const formulas=Object.fromEntries(ids.map(id=>[id,{name:id,category:'cleanser',volume:'40ml',sourceUrl:'https://example.com/'+id,ingredients:['정제수','글리세린'],checkedAt:'2026-12-04'}]));
const listings={products:ids.map(id=>({id,...formulas[id],officialUrl:formulas[id].sourceUrl}))};
const rec=id=>({lookupId:id,formulaHash:fingerprint(formulas[id]),facts:{facialUse:{value:'face',quote:'얼굴',sourceUrl:formulas[id].sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-04'}},observations:{sourceUrl:formulas[id].sourceUrl,checkedAt:'2026-12-04',status:'partial_evidence_hold'}});
const main={[a]:rec(a)}, B={[b]:rec(b)}, C={[c]:rec(c)};
const merge=(batches,patch={})=>mergeEvidence({main,batches,formulas,listings,fingerprint,...patch});
test('preserves main, adds distinct IDs, never mutates inputs',()=>{let snapshot=structuredClone(main);let r=merge([B,C]);assert.equal(Object.keys(r.evidence).length,3);assert.deepEqual(r.evidence[a],main[a]);assert.deepEqual(main,snapshot);assert.equal(r.approvalEffect,'none');});
test('PR order independent',()=>assert.deepEqual(merge([B,C]),merge([C,B])));
test('replay is idempotent',()=>{let r=merge([B,C]);let t=merge([B,C],{main:r.evidence});assert.deepEqual(t.evidence,r.evidence);assert.equal(t.added.length,0);assert.equal(t.duplicates.length,2);});
test('duplicate identical input accepted once',()=>assert.equal(merge([B,B]).added.length,1));
test('same hash, different fact or observation blocks entire batch',()=>{let x=structuredClone(B);x[b].observations.status='different';assert.throws(()=>merge([B,x]),/different evidence/);assert.equal(Object.keys(main).length,1);});
test('different current formula hash blocked',()=>{assert.throws(()=>merge([B],{formulas:{...formulas,[b]:{...formulas[b],ingredients:[...formulas[b].ingredients].reverse()}}}),/formula hash/);});
test('old main hash not silently overwritten',()=>assert.throws(()=>merge([B],{main:{...main,[b]:{...B[b],formulaHash:'0'.repeat(64)}}}),/version conflict/));
test('mismatched record ID rejected',()=>assert.throws(()=>merge([{[b]:rec(c)}]),/ID mismatch/));
test('missing formula or discontinued listing rejected',()=>{assert.throws(()=>merge([B],{formulas:{}}),/identity/);assert.throws(()=>merge([B],{listings:{...listings,discontinued:[{id:b}]}}),/identity/);});
test('wrong official source or malformed fact rejected',()=>{let x=structuredClone(B);x[b].facts.facialUse.sourceUrl='https://other.example';assert.throws(()=>merge([x]),/invalid fact/);});
test('PR delta extraction rejects deletion, edit and unexpected ID',()=>{assert.deepEqual(extractAdditions(main,{...main,...B},[b]),B);assert.throws(()=>extractAdditions(main,B,[b]),/deletes/);assert.throws(()=>extractAdditions(main,{...main,...B},[c]),/addition set/);assert.throws(()=>extractAdditions(main,{...main,[a]:rec(b),...B},[b]),/modifies/);});
test('same formula hash across different IDs stays separate',()=>{let f={...formulas[b]};let e={...rec(b),lookupId:c};let r=merge([B,{[c]:e}],{formulas:{...formulas,[c]:f},listings:{products:[listings.products[0],listings.products[1],{...listings.products[1],id:c}]}});assert.equal(r.added.length,2);assert.deepEqual(r.sharedHashes[0].ids,[b,c]);});
test('reviewed Bioderma snapshots preserve Abib, historical holds and current exact balm exclusion',()=>{
  const fixture=JSON.parse(readFileSync(new URL('./fixtures/bioderma-evidence-20261204.json',import.meta.url),'utf8'));
  const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
  const input={...fixture,fingerprint};
  const result=mergeEvidence(input);
  assert.equal(result.added.length,16);
  assert.equal(Object.keys(result.evidence).length,20);
  assert.deepEqual(mergeEvidence({...input,batches:[...fixture.batches].reverse()}),result);
  assert.deepEqual(mergeEvidence({...input,main:result.evidence}).evidence,result.evidence);
  for(const [id,e] of Object.entries(fixture.main)) assert.deepEqual(result.evidence[id],e);
  const before=evaluateBatch({...fixture,evidenceById:fixture.main,scopeCheck});
  const after=evaluateBatch({...fixture,evidenceById:result.evidence,scopeCheck});
  const targets=new Set(result.added);
  const targetRows=after.filter(r=>targets.has(r.lookupId));
  assert.equal(targetRows.length,16);
  // The exact 1463 balm is now out of scope; the other 15 must remain held.
  const balmId='lookup:bioderma:1463';
  const balmListing=fixture.listings.products.find(p=>p.id===balmId);
  assert.equal(scopeCheck(balmListing),'클렌징밤 제외 범위');
  const heldRows=targetRows.filter(r=>r.lookupId!==balmId);
  assert.equal(heldRows.length,15);
  assert.ok(heldRows.every(r=>r.status==='hold'));
  const excluded=targetRows.find(r=>r.lookupId===balmId);
  assert.equal(excluded.status,'excluded');
  assert.deepEqual(excluded.gaps,['out_of_scope_or_discontinued']);
  assert.equal(excluded.draft,undefined);
  assert.deepEqual(excluded,before.find(r=>r.lookupId===balmId));
  assert.deepEqual(after.filter(r=>!targets.has(r.lookupId)),before.filter(r=>!targets.has(r.lookupId)));
  // Replay the historical hold independently, only inside this fixture. Never
  // disable the current scope gate in the production evaluator or mutate approvals.
  const snapshot=structuredClone(fixture.approvals);
  const historicalScope=p=>p?.id===balmId?null:scopeCheck(p);
  const historical=evaluateBatch({...fixture,evidenceById:result.evidence,scopeCheck:historicalScope});
  const historicalRows=historical.filter(r=>targets.has(r.lookupId));
  assert.equal(historicalRows.length,16);
  assert.ok(historicalRows.every(r=>r.status==='hold'));
  assert.ok(historicalRows.find(r=>r.lookupId===balmId).gaps.includes('existing_recheck_hold_requires_explicit_resolution'));
  assert.deepEqual(fixture.approvals,snapshot);
  assert.equal(fixture.approvals.find(r=>r.lookupId===balmId).catalogAudit.status,'recheck_hold');
});

test('listed IDs obey bridge syntax without weakening existing evidence guards',()=>{
 const id='listed:0123456789abcdef01234567';
 const fixture={...formulas[b],name:'Synthetic listed cleanser'};
 const listing={...fixture,id,officialUrl:fixture.sourceUrl,sourceMarket:'KR'};
 const evidence={...rec(b),lookupId:id,formulaHash:fingerprint(fixture)};
 const input={main,batches:[{[id]:evidence}],formulas:{...formulas,[id]:fixture},listings:{products:[...listings.products,listing]},fingerprint};
 const r=mergeEvidence(input);
 assert.deepEqual(r.added,[id]);assert.deepEqual(r.evidence[a],main[a]);assert.equal(r.approvalEffect,'none');
 assert.deepEqual(mergeEvidence({...input,main:r.evidence}).evidence,r.evidence);
 assert.throws(()=>mergeEvidence({...input,listings:{products:listings.products}}),/identity/);
 assert.throws(()=>mergeEvidence({...input,listings:{...input.listings,discontinued:[{id}]}}),/identity/);
 assert.throws(()=>mergeEvidence({...input,batches:[{[id]:{...evidence,formulaHash:'0'.repeat(64)}}]}),/formula hash/);
 const wrong=structuredClone(evidence);wrong.facts.facialUse.sourceUrl='https://other.example/';
 assert.throws(()=>mergeEvidence({...input,batches:[{[id]:wrong}]}),/invalid fact/);
 const different=structuredClone(evidence);different.facts.facialUse.value='body';
 assert.throws(()=>mergeEvidence({...input,batches:[{[id]:evidence},{[id]:different}]}),/different evidence|fact_value_conflict/);
 for(const invalid of ['listed:123','listed:0123456789ABCDEF01234567','listed:0123456789abcdef012345678','listed:gggggggggggggggggggg']){
  assert.throws(()=>mergeEvidence({...input,batches:[{[invalid]:{...evidence,lookupId:invalid}}],formulas:{...formulas,[invalid]:fixture},listings:{products:[...listings.products,{...listing,id:invalid}]}}),/ID mismatch/);
 }
});

test('actual domestic listed bridge IDs reconcile synthetic empty evidence without altering approvals',async(t)=>{
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=n=>JSON.parse(readFileSync(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [published,actualFormulas,approvals,base,expansion,retail,sources]=['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(read);
 const actualListings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const expected=['listed:cfebdc967bc92493c0d53e25','listed:f412bfc59c8bc0901f8e837e','listed:c7c76ac70457d78fe493c26a','listed:01fcd9b731680a78c1024194'];
 const ids=expected.filter(id=>actualFormulas[id]&&!published[id]&&!approvals.some(a=>a.lookupId===id)&&actualListings.products.some(p=>p.id===id));
 if(!ids.length){t.skip('Historical listed targets no longer active/unassessed; syntax fixture remains');return;}
 // Synthetic empty evidence only in this test; no product assertion or approval is generated.
 const rows=Object.fromEntries(ids.map(id=>[id,{lookupId:id,formulaHash:fingerprint(actualFormulas[id]),facts:{},observations:{sourceUrl:actualFormulas[id].sourceUrl,checkedAt:actualFormulas[id].checkedAt,status:'synthetic_test_only'}}]));
 const args={main:published,batches:[{name:'synthetic-listed-identity-test',rows}],formulas:actualFormulas,listings:actualListings};
 const snapshot=structuredClone({args,approvals});
 const out=reconcileBatches(args);
 assert.deepEqual(out.blocked,[]);assert.deepEqual(out.added,[...ids].sort());assert.equal(out.approvalEffect,'none');
 const run=evidenceById=>evaluateBatch({listings:actualListings,formulas:actualFormulas,approvals,evidenceById,scopeCheck});
 const before=run(published),after=run(out.evidence);
 assert.deepEqual(after,before);
 assert.deepEqual(reconcileBatches({...args,main:out.evidence}).evidence,out.evidence);
 assert.deepEqual({args,approvals},snapshot);
 console.log('LISTED_EVIDENCE_IDENTITY '+JSON.stringify({ids,added:out.added,counts:before.reduce((x,r)=>(x[r.status]=(x[r.status]??0)+1,x),{}),approvalEffect:out.approvalEffect}));
});
