import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './evaluate.mjs';
import { reviewAlternativeFacts,buildAlternativeReviewQueue } from './alternativeEvidencePilot.mjs';
import { loadPilotInputs,hypotheticalGeneralAdult } from './runTieredEvidencePilot.mjs';
const id='lookup:test:1',formula={name:'테스트 수분 크림',category:'moisturizer',volume:'50ml',sourceUrl:'https://example.com/1',checkedAt:'2026-12-05',ingredients:['정제수','글리세린']};
const listing={id,name:formula.name,category:formula.category,volume:formula.volume,officialUrl:formula.sourceUrl,brand:'test'};
const hash=fingerprint(formula);
const record={key:'texture',value:'rich',lookupId:id,formulaHash:hash,identity:{formulaHash:hash,name:formula.name,volume:formula.volume,market:'KR',category:formula.category,verified:true,proof:'synthetic fixture only',proofUrl:'https://example.com/identity',reviewer:'fixture'},sourceType:'official_manufacturer_catalog',sourceUrl:'https://example.com/catalog',authorityProof:'synthetic fixture only',verification:'reviewed',quote:'synthetic fixture only',checkedAt:'2026-12-05'};
const review=(records,extra={})=>reviewAlternativeFacts({lookupId:id,formula,listing,records,...extra});
test('alternative official source is preserved, never impersonates original domestic product page',()=>{
 const r=review([record]);assert.equal(r.rejected.length,0);assert.equal(r.accepted.texture.sourceUrl,record.sourceUrl);assert.equal(r.accepted.texture.sourceType,record.sourceType);
});
test('wrong formula, market, volume, absent proof, unverified source, arbitrary safety or score are rejected',()=>{
 for(const x of [{...record,formulaHash:'bad'},{...record,identity:{...record.identity,market:'US'}},{...record,identity:{...record.identity,volume:'100ml'}},{...record,identity:{...record.identity,proof:''}},{...record,sourceType:'customer_review'},{...record,authorityProof:''},{...record,key:'tolerabilityReview',value:'safe'},{...record,key:'hydrationLevel',value:10},{...record,sourceType:'finished_product_test_report'}]){
  const r=review([x]);assert.deepEqual(r.accepted,{});assert.equal(r.rejected.length,1);
 }
});
test('conflicting evidence never overwrites existing fact and conflicting alternatives both stay out',()=>{
 assert.deepEqual(review([record],{existingFacts:{texture:{value:'light'}}}).accepted,{});
 assert.deepEqual(review([record,{...record,value:'light'},record]).accepted,{});
});
const fact=value=>({value,quote:'synthetic fixture only',sourceUrl:formula.sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:formula.checkedAt});
const inputs={listings:{products:[listing]},formulas:{[id]:formula},evidenceById:{[id]:{lookupId:id,formulaHash:hash,facts:{facialUse:fact('face'),useDirections:fact('apply'),role:fact('hydration')}}},context:hypotheticalGeneralAdult};
test('limited basic-care queue is proposal only, with no invented hydration, texture or risk score',()=>{
 const r=buildAlternativeReviewQueue(inputs);assert.equal(r.proposals.length,1);const x=r.proposals[0];
 assert.equal(x.strictStatus,'hold');assert.equal(x.comparativeTexture,null);assert.equal(x.hydrationScore,null);assert.equal(x.irritationScore,null);assert.equal(x.productionEffect,'none');assert.equal(x.requiresHumanReview,true);
 for(const context of [undefined,{}, {...hypotheticalGeneralAdult,sensitive:true},{...hypotheticalGeneralAdult,knownAllergies:['test']}])assert.equal(buildAlternativeReviewQueue({...inputs,context}).proposals.length,0);
 assert.equal(buildAlternativeReviewQueue({...inputs,approvals:[{lookupId:id,catalogAudit:{status:'recheck_hold'}}]}).proposals.length,0);
});
test('actual catalog: no mutations, no production effect; measure proposals by category',async()=>{
 const args=await loadPilotInputs(),before=JSON.stringify(args.evidenceById);
 const r=buildAlternativeReviewQueue({...args,context:hypotheticalGeneralAdult});
 assert.equal(JSON.stringify(args.evidenceById),before);assert.equal(r.approvalEffect,'none');assert.equal(buildAlternativeReviewQueue(args).proposals.length,0);
 for(const p of r.proposals){assert.equal(p.strictStatus,'hold');assert.equal(p.productionEffect,'none');assert.equal(p.hydrationScore,null);}
 const byCategory=r.proposals.reduce((a,p)=>(a[p.category]=(a[p.category]??0)+1,a),{});
 console.log('ALTERNATIVE_BASIC_REVIEW '+JSON.stringify({total:r.total,strictCounts:r.strictCounts,proposalCount:r.proposals.length,byCategory,ids:r.proposals.map(p=>p.lookupId),approvalEffect:r.approvalEffect}));
});
