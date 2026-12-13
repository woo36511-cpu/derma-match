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
