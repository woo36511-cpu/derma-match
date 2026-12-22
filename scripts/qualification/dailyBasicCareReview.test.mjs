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

test('retinoyl hyaluronate exact aliases are referred for separate active review, not inferred adverse reactions',()=>{
 for(const ingredient of ['소듐레티노일하이알루로네이트','Sodium Retinoyl Hyaluronate','소듐레티노일하이알루로네이트(50ppm)']){
  const formula={...f,ingredients:['정제수',ingredient]};
  assert.equal(daily.assess({...args,formula,hash:fingerprint(formula)}).reason,'active_or_ingredient_review');
 }
 for(const ingredient of ['소듐하이알루로네이트','Sodium Hyaluronate','다이포타슘글리시리제이트','징크글리시레티네이트']){
  const formula={...f,ingredients:['정제수',ingredient]};
  assert.ok(daily.buildRecord({...args,formula,hash:fingerprint(formula)}));
 }
});
