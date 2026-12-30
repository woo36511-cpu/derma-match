import { readUsageProfile } from './cleanserUsageProfile.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const sample={"lookupId":"lookup:test:1","formula":{"category":"cleanser","checkedAt":"2026-12-10","sourceUrl":"https://example.com/product"},"hash":"abc","now":1797033600000,"evidence":{"lookupId":"lookup:test:1","formulaHash":"abc","facts":{"useDirections":{"verification":"reviewed","sourceType":"official_domestic_product_page","sourceUrl":"https://example.com/product","checkedAt":"2026-12-10","quote":"미온수로 유화한 후","value":"마른 얼굴에 마사지 후 미온수로 유화하고 헹굼"}}}};
test('verified directions yield only descriptive attributes; no numeric performance',()=>{const p=readUsageProfile(sample);assert.equal(p.application.dryFace,true);assert.equal(p.application.rinse,true);assert.equal(p.application.emulsify,true);assert.equal(p.application.foam,null);assert.ok(Object.values(p.performance).every(x=>x===null));});
test('wrong hash, product, source and stale evidence are rejected',()=>{assert.equal(readUsageProfile({...sample,hash:'changed'}),null);assert.equal(readUsageProfile({...sample,lookupId:'other'}),null);assert.equal(readUsageProfile({...sample,formula:{...sample.formula,sourceUrl:'https://other.example/'}}),null);assert.equal(readUsageProfile({...sample,now:Date.parse('2027-04-01')}),null);});
test('makeup claim and pad directions do not imply performance or required double cleanse',()=>{const p=readUsageProfile({...sample,evidence:{...sample.evidence,facts:{useDirections:{...sample.evidence.facts.useDirections,value:'메이크업 제거 또는 아침 세안 시 화장솜에 적셔 사용'}}}});assert.equal(p.claimedPurpose.makeup,true);assert.equal(p.claimedPurpose.morningWash,true);assert.equal(p.application.cottonPad,true);assert.equal(p.application.rinse,null);assert.equal(p.performance.makeupRemoval,null);});

test('expired formula, unresolved conflict and negated rinse are not positive evidence',()=>{
 const change=(value)=>({...sample,evidence:{...sample.evidence,facts:{useDirections:{...sample.evidence.facts.useDirections,value}}}});
 assert.equal(readUsageProfile({...sample,formula:{...sample.formula,checkedAt:'2026-01-01'}}),null);
 assert.equal(readUsageProfile({...sample,evidence:{...sample.evidence,observations:{unresolvedVersionConflict:true}}}),null);
 assert.equal(readUsageProfile(change('화장솜에 적셔 닦고 물로 헹굴 필요 없음')).application.rinse,null);
 assert.equal(readUsageProfile(change('거품을 내지 않고 사용')).application.foam,null);
 assert.equal(readUsageProfile(change('미온수로 씻어 내세요')).application.rinse,true);
});

test('explicitly prohibited or unnecessary instructions are unknown, never positive',()=>{
 const read=value=>readUsageProfile({...sample,evidence:{...sample.evidence,facts:{useDirections:{...sample.evidence.facts.useDirections,value}}}});
 const cases=[
  ['dryFace','마른 얼굴에는 사용하지 마세요'],
  ['wetFace','젖은 얼굴에는 사용하지 마세요'],
  ['dryFace','건조한 얼굴에 바르지 마십시오'],
  ['wetFace','물기 있는 얼굴에 사용하지 마시기 바랍니다'],
  ['rinse','물로 헹굴 필요가 없습니다'],
  ['rinse','Do not rinse'],
  ['rinse','물로 헹구지 마세요'],
  ['foam','거품을 낼 필요가 없습니다'],
  ['foam','거품을 내지 말고 사용하세요'],
  ['foam','거품을 내지 마세요'],
  ['emulsify','유화하지 않고 사용하세요'],
  ['emulsify','유화할 필요가 없습니다'],
  ['emulsify','유화하지 마세요'],
  ['emulsify','유화하지 마십시오'],
  ['cottonPad','화장솜 없이 손으로 사용하세요'],
  ['cottonPad','화장솜은 사용하지 마세요'],
  ['maskMode','팩 사용 금지'],
  ['maskMode','마스크 사용 불가'],
  ['maskMode','팩으로 사용하지 마세요'],
 ];
 for(const [key,value] of cases){
  const result=read(value);
  assert.equal(result.application[key],null,value);
  assert.ok(Object.values(result.performance).every(x=>x===null));
 }
 assert.equal(read('메이크업 제거용이 아닙니다').claimedPurpose.makeup,null);
 assert.equal(read('아침 세안에는 사용하지 마세요').claimedPurpose.morningWash,null);
 assert.equal(read('화장솜에 적셔 사용하거나 화장솜 없이 사용').application.cottonPad,null);
 const positive=read('마른 얼굴에 바르고 화장솜으로 닦은 후 유화하고 물로 헹굼');
 for(const key of ['dryFace','cottonPad','emulsify','rinse'])assert.equal(positive.application[key],true,key);
});


test('stage labels require reviewed current product-specific evidence, never a subtype or a preceding step',()=>{
 const role=(quote,extra={})=>({...sample.evidence.facts.useDirections,value:'cleansing',quote,...extra});
 const read=(roleFact,value=sample.evidence.facts.useDirections.value,quote=sample.evidence.facts.useDirections.quote)=>readUsageProfile({...sample,evidence:{...sample.evidence,facts:{useDirections:{...sample.evidence.facts.useDirections,value,quote},...(roleFact?{role:roleFact}:{})}}});
 const unknown={firstCleanse:null,secondCleanse:null,standalone:null};
 assert.deepEqual(read().stage,unknown);
 for(const [label,key] of [['1차 세안제','firstCleanse'],['2차 세안제','secondCleanse'],['단독 세안 가능','standalone']]){
  assert.deepEqual(read(role(label)).stage,{...unknown,[key]:true});
  assert.deepEqual(read(undefined,label,label).stage,{...unknown,[key]:true});
 }
 assert.deepEqual(read(role('1차 세안제',{checkedAt:'2026-01-01'})).stage,unknown);
 assert.deepEqual(read(role('1차 세안제',{sourceUrl:'https://other.example/product'})).stage,unknown);
 assert.deepEqual(read(role('1차 세안제',{verification:'candidate'})).stage,unknown);
 assert.deepEqual(read(undefined,'1차 세안 후 사용','1차 세안 후 사용').stage,unknown);
 assert.deepEqual(read(undefined,'단독 세안 가능','물로 헹굼').stage,unknown);
 assert.deepEqual(read(role('1차 세안제'),'2차 세안제','2차 세안제').stage,unknown);
 assert.deepEqual(read(role('1차 세안제'),'1차 세안제로 사용하지 마세요').stage,unknown);
 assert.deepEqual(read(role('단독 세안 가능'),'이중 세안 필요').stage,unknown);
 assert.ok(Object.values(read(role('1차 세안제')).performance).every(x=>x===null));
});


test('complete reviewed apply-then-second-cleanse instruction establishes first-stage only',()=>{
 const unknown={firstCleanse:null,secondCleanse:null,standalone:null};
 const a='적당량을 덜어 얼굴 전체에 골고루 마사지하듯이 문지른 후 미온수 또는 티슈로 닦아내고 2차 세안합니다.';
 const b='적당량을 덜어 얼굴전체에 골고루 마사지하듯이 문지른 후, 미온수 또는 티슈로 닦아내고 2차 클렌저로 세안하여 줍니다.';
 const read=(quote,value=quote,extra={})=>readUsageProfile({...sample,evidence:{...sample.evidence,facts:{useDirections:{...sample.evidence.facts.useDirections,quote,value,...extra}}}});
 for(const direction of [a,b]){
  const result=read(direction);
  assert.deepEqual(result.stage,{...unknown,firstCleanse:true});
  assert.ok(Object.values(result.performance).every(x=>x===null));
  assert.deepEqual(read(direction,'1차 세안제').stage,{...unknown,firstCleanse:true});
  for(const conflict of ['2차 세안제','2차 세안은 필요하지 않습니다','2차 클렌저로 사용하지 마세요','단독 사용 가능','물로 헹굼']){
   assert.deepEqual(read(direction,conflict).stage,unknown,conflict);
  }
  assert.deepEqual(read(direction+' 2차 세안은 하지 마세요').stage,unknown);
  assert.deepEqual(read('1차 세안 후 사용',direction).stage,unknown);
  assert.deepEqual(read('물로 헹굼',direction).stage,unknown);
  assert.equal(read(direction,direction,{verification:'candidate'}),null);
  assert.equal(read(direction,direction,{sourceUrl:'https://other.example/product'}),null);
 }
 for(const direction of ['2차 세안합니다','1차 세안 후 사용','2차 세안 후 사용','적당량을 덜어 얼굴 전체에 골고루 마사지하듯이 문지른 후 미온수 또는 티슈로 닦아내고 2차 세안하지 않습니다.','적당량을 덜어 얼굴 전체에 골고루 마사지하듯이 문지른 후 미온수 또는 티슈로 닦아내고 2차 세안합니다. 단, 2차 세안은 필요하지 않습니다.']){
  assert.deepEqual(read(direction).stage,unknown,direction);
 }
});

test('conditional reviewed instructions remain distinct from unconditional stages and performance',()=>{
 const one='선크림만 바른 날이라면 1회 세안으로 쓰도록 만든 제품입니다.';
 const two='메이크업을 한 날은 클렌징 밤·오일로 먼저 지우고 이 제품으로 마무리하세요.';
 const role={...sample.evidence.facts.useDirections,value:'cleansing',quote:one};
 const unknown={standaloneSunscreenOnly:null,secondCleanseAfterMakeup:null};
 const read=(r=role,quote='물로 헹굼',value=quote,extra={})=>readUsageProfile({...sample,evidence:{...sample.evidence,facts:{role:r,useDirections:{...sample.evidence.facts.useDirections,quote,value,...extra}}}});
 const only=read();
 assert.deepEqual(only.conditionalStage,{...unknown,standaloneSunscreenOnly:true});
 assert.deepEqual(only.stage,{firstCleanse:null,secondCleanse:null,standalone:null});
 assert.deepEqual(read(role,two).conditionalStage,{standaloneSunscreenOnly:true,secondCleanseAfterMakeup:true});
 assert.deepEqual(read(role,two,'물로 헹굼').conditionalStage,unknown);
 assert.deepEqual(read(role,'선크림만 바른 날이라도 1회 세안은 불가').conditionalStage,unknown);
 assert.deepEqual(read({...role,checkedAt:'2026-01-01'}).conditionalStage,unknown);
 assert.deepEqual(read({...role,sourceUrl:'https://other.example'}).conditionalStage,unknown);
 assert.deepEqual(read({...role,verification:'candidate'}).conditionalStage,unknown);
 assert.deepEqual(read({...role,quote:'밀크 폼'}).conditionalStage,unknown);
 assert.equal(read(role,two,two,{verification:'candidate'}),null);
 assert.ok(Object.values(only.performance).every(x=>x===null));
});
