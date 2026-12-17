import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,fingerprint} from './evaluate.mjs';
import {mergeEvidence} from './mergeEvidence.mjs';
const now=Date.parse('2026-12-08T12:00:00Z'), checkedAt='2026-12-07T00:00:00Z',lookupId='lookup:synthetic:1',sourceUrl='https://example.test/product/1';
function fixture(category='moisturizer',patch={},extra={}){
 const f={name:category==='cleanser'?'가상 젤 세안제':'가상 보습 제품',category,volume:'50ml',sourceUrl,checkedAt,ingredients:category==='cleanser'?['정제수','소듐코코일이세티오네이트','글리세린']:['정제수','글리세린','스쿠알란'],...patch};
 const listing={id:lookupId,name:f.name,category:f.category,volume:f.volume,officialUrl:f.sourceUrl,brand:'가상'};
 const facts=Object.fromEntries(Object.entries({facialUse:['face','얼굴에 사용'],useDirections:[category==='cleanser'?'얼굴에 문지른 뒤 물로 헹궈주세요':'얼굴에 펴 바름','가상 공식 사용법'],role:[category==='cleanser'?'cleansing':'hydration','가상 공식 용도'],texture:['light','가벼운 제형'],skinTarget:['dry','건조한 피부용'],routineFormat:[category==='cleanser'?'gel':'leave_on','가상 공식 제형 및 용도'],precautions:['ordinary_use_precautions','이상 반응 발생 시 사용 중단'],...extra}).map(([key,[value,quote]])=>[key,{value,quote,sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt}]));
 const evidence={lookupId,formulaHash:fingerprint(f),facts,observations:{sourceUrl,checkedAt}};
 return {lookupId,listing,formula:f,evidence,now};
}
test('ordinary dry/light products in all four slots use independent target and texture axes without invented clinical claims',()=>{
 for(const category of ['cleanser','toner','serum','moisturizer']){
  const x=fixture(category),r=evaluate(x);
  assert.equal(r.status,'ready_for_integration');
  assert.equal(r.draft.hydrationLevel,3);assert.equal(r.draft.texture,'light');
  assert.deepEqual(r.draft.skinTypes,['건성']);assert.equal(r.draft.sensitivitySafe,false);
  assert.equal(r.draft.beginnerFriendly,false);assert.equal(r.draft.catalogAudit.internalAssessment.postWashComfort,'unconfirmed');
  assert.equal(r.draft.catalogAudit.internalAssessment.measuredTolerability,false);
  assert.equal(r.draft.careProfile.soothingSupport,0);assert.equal(r.draft.careProfile.barrierSupport,0);
 }
});
test('ordinary route fails closed on missing target, official facts, high risk, format, conflict, stale formula and prior holds',()=>{
 const x=fixture();for(const field of ['skinTarget','routineFormat','precautions','facialUse','useDirections','role']){
  const facts={...x.evidence.facts};delete facts[field];assert.equal(evaluate({...x,evidence:{...x.evidence,facts}}).status,'hold',field);
 }
 for(const y of [fixture('moisturizer',{ingredients:['정제수','글리세린','향료']}),fixture('moisturizer',{name:'가상 미백 크림'}),fixture('cleanser',{ingredients:['정제수','베타인']}),fixture('cleanser',{}, {useDirections:['물을 사용하지 않고 헹구지 마세요','가상'] }),fixture('moisturizer',{checkedAt:'2026-01-01'}),fixture('serum',{}, {skinTarget:['all','모든 피부']})])assert.equal(evaluate(y).status,'hold');
 assert.equal(evaluate({...x,evidence:{...x.evidence,formulaHash:'bad'}}).status,'hold');
 assert.equal(evaluate({...x,evidence:{...x.evidence,observations:{...x.evidence.observations,unresolvedVersionConflict:true}}}).status,'hold');
 assert.equal(evaluate({...x,existing:{catalogAudit:{status:'recheck_hold'}}}).status,'hold');
 assert.equal(evaluate({...x,excluded:true}).status,'excluded');
});
test('merge contract accepts new verified descriptive fields but rejects invented or unsupported values',()=>{
 const x=fixture(),args={main:{},listings:{products:[x.listing]},formulas:{[lookupId]:x.formula},fingerprint};
 assert.deepEqual(mergeEvidence({...args,batches:[{[lookupId]:x.evidence}]}).added,[lookupId]);
 for(const [k,v] of [['skinTarget','all'],['routineFormat','peel'],['precautions','zero_irritation']]){
  const row={...x.evidence,facts:{...x.evidence.facts,[k]:{...x.evidence.facts[k],value:v}}};
  assert.throws(()=>mergeEvidence({...args,batches:[{[lookupId]:row}]}),/invalid holistic fact/);
 }
});

test('ordinary route defers existing functional and pack-use observation spellings',()=>{
 const ordinary=fixture('toner'); assert.equal(evaluate(ordinary).status,'ready_for_integration');
 for(const [category,key,value] of [
  ['toner','officialFunctional','용기 주름개선 표시 주장, 기능성 보고서 원본 확인 중'],
  ['cleanser','officialClaim','팩 겸용 표시, 모든 피부용'],
  ['cleanser','officialFormat','팩 사용 후 물로 헹구는 형식'],
  ['serum','officialFormat','스킨팩으로 사용 가능']
 ]){
   const x=fixture(category);
   const evidence={...x.evidence,observations:{...x.evidence.observations,[key]:value}};
   const actual=evaluate({...x,evidence});
   assert.equal(actual.status,'hold',key+': '+value);assert.equal(actual.draft,undefined);
 }
 assert.equal(evaluate(fixture('cleanser',{name:'가상 밀크 팩 클렌저'})).status,'hold');
});

test('functional states preserve negative and unknown in strict and holistic paths',()=>{
 for(const strict of [false,true]){
  const x=fixture('toner',{},strict?{texture:['medium','가상 제형'],tolerabilityReview:['general_use_no_unresolved_signal','가상 검토'],fitBand:['normal_medium','가상 적합도']}:{});
  if(strict)for(const k of ['skinTarget','routineFormat','precautions'])delete x.evidence.facts[k];
  assert.equal(evaluate(x).status,'ready_for_integration');
  for(const label of ['기능성 심사/보고 N 표시','기능성 표시 미확인','미백 기능성 미확인','미백 기능성 해당 없음']){
   const result=evaluate({...x,evidence:{...x.evidence,observations:{functionalLabel:label}}});assert.equal(result.status,'ready_for_integration',label);
  }
  for(const [label,gap] of [['기능성 심사 또는 보고 표시; 세부 기능 미확인','separate_special_use_review'],['미백·주름개선 이중 기능성 / 고시 해당 없음','functional_source_conflict_review']]){
   const result=evaluate({...x,evidence:{...x.evidence,observations:{functionalLabel:label}}});assert.equal(result.status,'hold');assert.ok(result.gaps.includes(gap));assert.equal(result.draft,undefined);
  }
 }
});
test('active caution is independent of declaration',()=>{for(const active of ['코직애씨드','바쿠치올','Bakuchiol (100ppm)'])assert.equal(evaluate(fixture('toner',{ingredients:['정제수','글리세린',active]})).status,'hold');});

test('verified alternate texture fills a missing descriptive field; never waives conflict, formula or safety review',()=>{
 const x=fixture(),f=x.formula,hash=fingerprint(f),id=x.lookupId,url='https://example.test/domestic-disclosure';
 const texture={...x.evidence.facts.texture,sourceUrl:url,sourceType:'authorized_retailer_disclosure'};
 const row={status:'reviewed',lookupId:id,formulaHash:hash,canonicalUrl:f.sourceUrl,name:f.name,volume:f.volume,category:f.category,market:'KR',sourceType:texture.sourceType,sourceUrl:url,authorityProofUrl:url,identityProofUrl:url,authorityProof:'synthetic authority fixture',identityProof:'synthetic identity fixture',manufacturer:'fixture',responsibleSeller:'fixture',observedSku:'fixture',directAccessVerified:true,sameDomesticSkuVerified:true,displayedFormulaHash:hash,observedIngredients:[...f.ingredients],formulaProofUrl:url,identityBasis:'official_sku_cross_reference',unresolvedVersionConflict:false,checkedAt,functionalStatus:'none',ordinaryUseReviewed:true,unresolvedCautions:false,cautionReview:'synthetic review fixture',facts:{texture}};
 const facts={...x.evidence.facts};delete facts.texture;
 const evidence={...x.evidence,facts};
 // Isolate the original alternate-texture contract from the new limited route.
 const args={...x,evidence,now,allowUnknownTexture:false};
 assert.equal(evaluate(args).status,'hold');
 const r=evaluate({...args,alternate:row});
 assert.equal(r.status,'ready_for_integration');
 assert.equal(r.draft.catalogAudit.assessmentBasis.texture.sourceUrl,url);
 assert.equal(r.draft.catalogAudit.assessmentBasis.texture.evidenceTier,'B');
 assert.equal(r.draft.catalogAudit.internalAssessment.measuredTolerability,false);
 for(const bad of [{status:'pending'},{displayedFormulaHash:'wrong'},{observedIngredients:[...f.ingredients,'향료']},{unresolvedVersionConflict:true},{directAccessVerified:false}])assert.equal(evaluate({...args,alternate:{...row,...bad}}).status,'hold');
 const conflict={...row,facts:{texture:{...texture,value:'rich'}}};
 assert.equal(evaluate({...x,alternate:conflict,now}).status,'hold');
 const noPrecautions={...facts};delete noPrecautions.precautions;
 assert.equal(evaluate({...args,evidence:{...evidence,facts:noPrecautions},alternate:row}).status,'hold');
});

test('actual collection queue keeps functional identity and source conflicts deferred',()=>{
 const report=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('./run.mjs',import.meta.url)),fileURLToPath(new URL('../../',import.meta.url)),fileURLToPath(new URL('../../src/data/catalogQualificationEvidence.json',import.meta.url))],{encoding:'utf8',maxBuffer:32*1024*1024}));
 const deferred=report.holisticQueue.flatMap(q=>q.deferredReview),pending=report.holisticQueue.flatMap(q=>q.next);
 const keys=['functional_identity_review_pending','functional_source_conflict_review'];
 assert.ok(pending.every(row=>!row.gaps.some(g=>keys.includes(g))));
 const target=report.results.find(x=>x.lookupId==='lookup:avca:236');
 if(target?.gaps.includes('functional_identity_review_pending')&&!report.results.some(x=>x.lookupId===target.lookupId&&x.status==='existing_reviewed')){
  assert.ok(deferred.some(x=>x.lookupId===target.lookupId&&x.gaps.includes('functional_identity_review_pending')));
 }
 assert.equal(report.volumeVariantReview.approvalEffect,'none');
});
import './volumeVariantReview.test.mjs';

test('target-limited ordinary route does not require fabricated texture; explicit conflicts and oily targets still hold',()=>{
 for(const category of ['cleanser','toner','serum','moisturizer']){
  const x=fixture(category),facts={...x.evidence.facts};delete facts.texture;
  const evidence={...x.evidence,facts};
  const before=evaluate({...x,evidence,allowUnknownTexture:false});
  const after=evaluate({...x,evidence});
  assert.equal(before.status,'hold');
  assert.equal(after.status,'ready_for_integration');
  assert.equal(after.draft.recommendationScope,'ordinary_target_limited');
  assert.equal(after.draft.texture,null);
  assert.equal(after.draft.careProfile.lightweightFit,0);
  assert.equal(after.draft.sensitivitySafe,false);
  assert.equal(after.draft.catalogAudit.internalAssessment.textureBasis,'unconfirmed_no_ranking_contribution');
  assert.equal(after.draft.catalogAudit.internalAssessment.measuredTolerability,false);
  for(const target of ['oily','combination','combination_oily']){
   assert.equal(evaluate({...x,evidence:{...evidence,facts:{...facts,skinTarget:{...facts.skinTarget,value:target}}}}).status,'hold');
  }
  assert.equal(evaluate({...x,evidence:{...evidence,facts:{...facts,texture:{...x.evidence.facts.texture,unresolvedConflict:true}}}}).status,'hold');
  assert.equal(evaluate({...x,evidence:{...evidence,facts:{...facts,precautions:null}}}).status,'hold');
 }
});

test('public descriptive alternate source fills target, format and precautions with exact verified formula, not measurements',()=>{
 const x=fixture(),f=x.formula,hash=fingerprint(f),id=x.lookupId,url='https://example.test/public-domestic';
 const keys=['skinTarget','routineFormat','precautions'];
 const facts={...x.evidence.facts};
 const alternateFacts=Object.fromEntries(keys.map(k=>[k,{...facts[k],sourceUrl:url,sourceType:'authorized_retailer_disclosure'}]));
 for(const k of keys)delete facts[k];
 const evidence={...x.evidence,facts};
 const alternate={status:'reviewed',lookupId:id,formulaHash:hash,canonicalUrl:f.sourceUrl,name:f.name,volume:f.volume,category:f.category,market:'KR',sourceType:'authorized_retailer_disclosure',sourceUrl:url,authorityProofUrl:url,identityProofUrl:url,authorityProof:'synthetic authority fixture',identityProof:'synthetic identity fixture',manufacturer:'fixture',responsibleSeller:'fixture',observedSku:'fixture',directAccessVerified:true,sameDomesticSkuVerified:true,displayedFormulaHash:hash,observedIngredients:[...f.ingredients],formulaProofUrl:url,identityBasis:'official_sku_cross_reference',unresolvedVersionConflict:false,checkedAt,functionalStatus:'none',ordinaryUseReviewed:true,unresolvedCautions:false,cautionReview:'synthetic review fixture',facts:alternateFacts};
 assert.equal(evaluate({...x,evidence}).status,'hold');
 const r=evaluate({...x,evidence,alternate});
 assert.equal(r.status,'ready_for_integration');
 for(const k of keys){assert.equal(r.draft.catalogAudit.assessmentBasis[k].sourceUrl,url);assert.equal(r.draft.catalogAudit.assessmentBasis[k].evidenceTier,'B');}
 assert.equal(r.draft.sensitivitySafe,false);
 assert.equal(r.draft.catalogAudit.internalAssessment.measuredHydration,false);
 assert.equal(r.draft.catalogAudit.internalAssessment.measuredTolerability,false);
 for(const patch of [{status:'pending'},{unresolvedVersionConflict:true},{unresolvedCautions:true},{observedIngredients:undefined},{observedIngredients:[...f.ingredients,'향료']},{directAccessVerified:false},{checkedAt:'2025-01-01'},{facts:{...alternateFacts,skinTarget:{...alternateFacts.skinTarget,value:'all'}}},{facts:{...alternateFacts,routineFormat:{...alternateFacts.routineFormat,value:'peel'}}},{facts:{...alternateFacts,precautions:{...alternateFacts.precautions,quote:'완전히 안전합니다'}}}]){
   assert.equal(evaluate({...x,evidence,alternate:{...alternate,...patch}}).status,'hold');
 }
 const conflict={...alternate,facts:{...alternateFacts,skinTarget:{...alternateFacts.skinTarget,value:'oily'}}};
 assert.equal(evaluate({...x,alternate:conflict}).status,'hold');
 assert.equal(evaluate({...x,evidence,alternate,existing:{catalogAudit:{status:'recheck_hold'}}}).status,'hold');
 assert.equal(evaluate({...x,evidence,alternate,excluded:true}).status,'excluded');
});
