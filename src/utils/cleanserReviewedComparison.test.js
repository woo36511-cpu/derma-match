import {createHash} from 'crypto';
import formulas from '../data/verifiedRoutineFormulas.json';
import {cleanserFormulaFingerprint} from './cleanserFormulaFingerprint';
import {getCleanserReviewedComparison} from './cleanserReviewedComparison';
import {getRecommendationBreakdown} from './recommendationScoring';
import {products} from '../data/products';
import {getProductEvidenceStatus} from './productEvidence';
const hash=f=>createHash('sha256').update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest('hex');
const id='lookup:fixture:1', now=Date.parse('2026-12-14T01:00:00+09:00');
const f={name:'테스트 클렌저',category:'cleanser',volume:'120ml',sourceUrl:'https://example.com/product',ingredients:['정제수','글리세린'],checkedAt:'2026-12-13'};
const p={id:999,name:f.name,category:'cleanser',volume:f.volume,link:f.sourceUrl,fullIngredients:f.ingredients,legacyLookupIds:[id],evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}};
const record={lookupId:id,formulaHash:hash(f),facts:{useDirections:{verification:'reviewed',sourceType:'official_domestic_product_page',sourceUrl:f.sourceUrl,checkedAt:'2026-12-13',quote:'물로 헹굼',value:'마른 얼굴에 바르고 미온수로 헹굼'}}};
const read=(product=p,evidence={eligible:true},context={cleanserUsagePreference:'rinse'},ff=f,rr=record,time=now)=>getCleanserReviewedComparison(product,evidence,context,{[id]:ff},{[id]:rr},time);
test('portable catalog hash exactly matches Node for every current formula and changed ingredients',()=>{
 for(const value of [...Object.values(formulas),f,{...f,name:'한글 😀 % +'}])expect(cleanserFormulaFingerprint(value)).toBe(hash(value));
 const changed={...f,ingredients:['정제수']};expect(cleanserFormulaFingerprint(changed)).not.toBe(hash(f));expect(cleanserFormulaFingerprint(changed)).toBe(hash(changed));
});
test('only current exact eligible identity can supply descriptive comparison; unknown performance remains null',()=>{
 const r=read();expect(r.preferenceMatch).toBe(true);expect(r.application.dryFace).toBe(true);expect(Object.values(r.performance).every(x=>x===null)).toBe(true);
 expect(read(p,{eligible:true},{cleanserUsagePreference:'foam'}).preferenceMatch).toBeNull();
 expect(read(p,{eligible:true},{cleanserUsagePreference:'cleansingPower'}).preferenceMatch).toBeNull();
 expect(read({...p,volume:'15ml'})).toBeNull();expect(read({...p,legacyLookupIds:[]})).toBeNull();expect(read(p,{eligible:false})).toBeNull();
 expect(read(p,{eligible:true},{},f,{...record,formulaHash:'0'.repeat(64)})).toBeNull();
 expect(read(p,{eligible:true},{},f,{...record,unresolvedConflict:true})).toBeNull();
 expect(read(p,{eligible:true},{},f,record,Date.parse('2027-04-01'))).toBeNull();
});
test('runtime recommendation exposes comparison without changing the existing numerical score',()=>{
 for(const product of products.filter(p=>getProductEvidenceStatus(p).eligible&&p.category==='cleanser')){
  const base=getRecommendationBreakdown(product,5,{slot:'cleanser'});
  const explicit=getRecommendationBreakdown(product,5,{slot:'cleanser',cleanserUsagePreference:'rinse'});
  expect(explicit.total).toBe(base.total);expect(explicit.parts).toEqual(base.parts);
  expect(explicit.cleanserReviewedComparison===null||Object.values(explicit.cleanserReviewedComparison.performance).every(x=>x===null)).toBe(true);
 }
});

test('runtime comparison requires cleanser scope and never leaks negated instructions into preference matches',()=>{
 expect(read({...p,category:'serum'})).toBeNull();
 expect(read({...p,category:'cleansing_balm'})).toBeNull();
 for(const value of ['화장솜 없이 사용하고 유화하지 마세요','화장솜은 사용하지 마십시오. 유화하지 마시기 바랍니다']){
 const rr={...record,facts:{useDirections:{...record.facts.useDirections,value}}};
 for(const preference of ['cottonPad','emulsify']){
  const result=read(p,{eligible:true},{cleanserUsagePreference:preference},f,rr);
  expect(result.preferenceMatch).toBeNull();
  expect(result.application[preference]).toBeNull();
  expect(Object.values(result.performance).every(x=>x===null)).toBe(true);
 }
 }
});


test('stage preference is explicit metadata for eligible exact formula only; no implied double cleansing',()=>{
 const role={...record.facts.useDirections,value:'cleansing',quote:'1차 세안제'};
 const rr={...record,facts:{...record.facts,role}};
 const match=read(p,{eligible:true},{cleanserStagePreference:'firstCleanse'},f,rr);
 expect(match.stage).toEqual({firstCleanse:true,secondCleanse:null,standalone:null});
 expect(match.stagePreferenceMatch).toBe(true);
 expect(read(p,{eligible:true},{cleanserStagePreference:'standalone'},f,rr).stagePreferenceMatch).toBeNull();
 expect(read(p,{eligible:false},{cleanserStagePreference:'firstCleanse'},f,rr)).toBeNull();
 expect(read(p,{eligible:true},{cleanserStagePreference:'firstCleanse'},f,record).stagePreferenceMatch).toBeNull();
 for(const product of products.filter(p=>getProductEvidenceStatus(p).eligible&&p.category==='cleanser')){
  const base=getRecommendationBreakdown(product,5,{slot:'cleanser'});
  const explicit=getRecommendationBreakdown(product,5,{slot:'cleanser',cleanserStagePreference:'firstCleanse'});
  expect(explicit.total).toBe(base.total);
  expect(explicit.parts).toEqual(base.parts);
 }
});

test('conditional stage matches only an explicit use condition, not a general standalone request',()=>{
 const role={...record.facts.useDirections,value:'cleansing',quote:'선크림만 바른 날이라면 1회 세안으로 쓰도록 만든 제품입니다.'};
 const rr={...record,facts:{...record.facts,role}};
 const run=condition=>read(p,{eligible:true},{cleanserStagePreference:'standalone',cleanserUseCondition:condition},f,rr);
 expect(run('sunscreenOnly').conditionalStagePreferenceMatch).toBe(true);
 expect(run('sunscreenOnly').stagePreferenceMatch).toBeNull();
 expect(run(undefined).conditionalStagePreferenceMatch).toBeNull();
 expect(run('waterproofSunscreen').conditionalStagePreferenceMatch).toBeNull();
 expect(run('afterMakeupRemoval').conditionalStagePreferenceMatch).toBeNull();
 expect(Object.values(run('sunscreenOnly').performance).every(x=>x===null)).toBe(true);
});
