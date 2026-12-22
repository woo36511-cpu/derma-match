import test from 'node:test';
import assert from 'node:assert/strict';
import daily from '../../src/utils/dailyBasicCareReview.js';
import {fingerprint,evaluate} from './evaluate.mjs';
const id='lookup:fixture:daily',sourceUrl='https://example.test/daily',now=Date.parse('2026-12-21T01:00:00+09:00');
const f={name:'가상 데일리 토너',category:'toner',sourceUrl,checkedAt:'2026-12-20',ingredients:['정제수','향료']};
const p={id,name:f.name,brand:'fixture',category:f.category,officialUrl:sourceUrl,sourceMarket:'KR'};
const args={id,listing:p,formula:f,hash:fingerprint(f),now};
const fact=value=>({value,quote:String(value),sourceUrl,sourceType:'official_domestic_product_page',checkedAt:'2026-12-20',verification:'reviewed'});
const entry=(facts={},observations={})=>({lookupId:id,formulaHash:args.hash,facts,observations});
test('daily product requires no separate directions, volume, hydration signal or texture measurement',()=>{
 const record=daily.buildRecord(args);
 assert.equal(record.volume,null);assert.equal(record.hydrationLevel,null);
 assert.equal(record.dailyReview.faceBasis,'verified_daily_category_inference');
 assert.equal(record.dailyReview.directionsBasis,'not_required_for_daily_eligibility');
 assert.deepEqual(record.dailyReview.cautionIngredients,['향료']);
 assert.equal(record.sensitivitySafe,false);
 const strict=evaluate({lookupId:id,listing:p,formula:f,now});
 assert.equal(strict.status,'hold');assert.equal(strict.formulaHash,args.hash);assert.deepEqual(strict.gaps,['strict_volume_unverified']);
});
test('known safety, source, scope and contradictory optional facts remain vetoes',()=>{
 for(const e of [entry({}, {confirmedAdverseReaction:true}),{...entry(),unresolvedConflict:true},entry({facialUse:fact('body')}),entry({routineFormat:fact('foam')}),entry({useDirections:fact('물로 헹구기')}),entry({}, {functionalStatus:'미백 표시 불명확'}),entry({}, {cautionSignal:'확인되지 않은 이상 반응 문구'}),entry({}, {officialClaim:'필링으로 주 1회'}),entry({}, {officialClaim:'바디 전용'})]) assert.equal(daily.buildRecord({...args,evidence:e}),null);
 for(const variation of [{listing:{...p,officialUrl:'https://example.test/other'}},{listing:{...p,discontinued:true}},{formula:{...f,ingredients:[]}},{listing:{...p,usageArea:'body_only'}},{listing:{...p,volume:'100ml'},formula:{...f,volume:'50ml'}}])assert.equal(daily.buildRecord({...args,...variation}),null);
});
test('daily wash classification does not infer a first/second cleanse or atypical usage; special products separate',()=>{
 for(const [name,category,expected] of [['가상 클렌징폼','cleanser',true],['가상 클렌징워터','cleanser',false],['가상 필링 토너','toner',false],['가상 마스크 크림','moisturizer',false],['가상 세럼','serum',true],['가상 크림','moisturizer',true],['가상 선크림','sunscreen',false]]){
  const formula={...f,name,category},listing={...p,name,category};
  assert.equal(Boolean(daily.buildRecord({...args,listing,formula,hash:fingerprint(formula)})),expected);
 }
});
test('ordinary warning and preservative names are not mistaken for special uses, but exfoliating/retinoid active signals still need review',()=>{
 const formula={...f,ingredients:['정제수','페녹시에탄올','트라이에탄올아민','*리모넨','아스코빅애씨드','향료']};
 const ret=daily.buildRecord({...args,formula,hash:fingerprint(formula)});
 assert.deepEqual(ret.dailyReview.cautionIngredients,['리모넨','아스코빅애씨드','향료']);
 for(const name of ['레티놀','살리실릭애씨드','글루코노락톤','카프릴로일살리실릭애씨드(100ppm)']){
  const variant={...formula,ingredients:[...formula.ingredients,name]};
  assert.equal(daily.buildRecord({...args,formula:variant,hash:fingerprint(variant)}),null);
 }
});
test('sunscreen daily minimum additionally requires exact reviewed SPF/PA, not an inferred protection score',()=>{
 const formula={...f,name:'가상 선크림',category:'sunscreen'};
 const listing={...p,name:formula.name,category:'sunscreen'};
 const hash=fingerprint(formula),a={...args,formula,listing,hash};
 const sun={value:{spf:'50+',pa:'++++'},quote:'SPF50+ PA++++',sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-20'};
 assert.equal(daily.buildRecord(a),null);
 const e={lookupId:id,formulaHash:hash,facts:{sunProtection:sun}};
 const record=daily.buildRecord({...a,evidence:e});
 assert.deepEqual(record.dailyReview.sunProtection,sun.value);assert.equal(record.hydrationLevel,null);
 assert.equal(daily.buildRecord({...a,evidence:{...e,facts:{sunProtection:{...sun,value:{spf:'100',pa:'++++'}}}}}),null);
});

import { readFileSync } from 'node:fs';
import { manualApprovalReviews,manualApprovalReviewReason } from './manualApprovalReview.mjs';
import { proposeBasicCareApprovals } from './proposeBasicCareApprovals.mjs';
test('manual approval review preserves exact prior exclusions and does not block other candidates',async()=>{
 const all=JSON.parse(readFileSync(new URL('../../src/data/verifiedRoutineFormulas.json',import.meta.url),'utf8'));
 const strict=JSON.parse(readFileSync(new URL('../../src/data/catalogRecommendationApprovals.json',import.meta.url),'utf8'));
 const basic=JSON.parse(readFileSync(new URL('../../src/data/basicCareRecommendationApprovals.json',import.meta.url),'utf8'));
 const held=Object.keys(manualApprovalReviews);
 assert.equal(held.length,7);
 const formulas={[id]:f}; const products=[p];
 for(const key of held){
  const formula=all[key]; assert.ok(formula,key); const hash=fingerprint(formula);
  assert.equal(hash,manualApprovalReviews[key].formulaHash,key);
  assert.equal(manualApprovalReviewReason(key,hash),'manual_approval_review_pending');
  assert.equal(manualApprovalReviewReason(key,'changed'),'manual_approval_identity_review');
  assert.ok(!strict.some(x=>x.lookupId===key)); assert.ok(!basic.records.some(x=>x.lookupId===key));
  const listing={id:key,name:formula.name,brand:'review fixture',category:formula.category,volume:formula.volume,officialUrl:formula.sourceUrl,sourceMarket:'KR'};
  const evaluated=evaluate({lookupId:key,listing,formula,now:Date.parse('2026-12-23T09:00:00+09:00')});
  assert.equal(evaluated.status,'hold');assert.ok(evaluated.gaps.includes('manual_approval_review_pending'));assert.equal(evaluated.draft,undefined);
  formulas[key]=formula;products.push(listing);
 }
 assert.equal(manualApprovalReviewReason(id,fingerprint(f)),null);
 const select=async records=>records.map(x=>({...x,id:x.lookupId}));
 const result=await proposeBasicCareApprovals({registry:{records:[]},formulas,listings:{products,discontinued:[]},evidenceById:{},occupiedCheck:()=>false,select,selectTarget:select,experienceCheck:async()=>true,experienceUnavailableCheck:async()=>true,allowPractical:true,allowDailyMinimum:true,now:Date.parse('2026-12-23T09:00:00+09:00')});
 assert.deepEqual(result.added.map(x=>x.lookupId),[id]);
 assert.ok(held.every(key=>result.dailyReviewResults.some(x=>x.lookupId===key&&x.reason==='manual_approval_review_pending')));
 assert.ok(held.every(key=>!result.registry.records.some(x=>x.lookupId===key)));
});
