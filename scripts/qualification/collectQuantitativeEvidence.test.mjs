import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {collectQuantitativeEvidence as collect} from './collectQuantitativeEvidence.mjs';
const load=createRequire(import.meta.url),id='lookup:torriden:2393';
const formula=load('../../src/data/verifiedRoutineFormulas.json')[id];
const evidence=load('../../src/data/catalogQualificationEvidence.json')[id];
const base={formula,product:{id,officialUrl:formula.sourceUrl,name:formula.name,category:formula.category,volume:formula.volume},
 result:{status:'formula_analysis_ready_for_review',ingredients:formula.ingredients},
 checkedAt:'2026-12-29T00:00:00Z',html:'<p>판테놀 2%</p><table><tr><th>pH</th><td>5.5 ± 0.5</td></tr></table><p>성인 20명 24시간 보습력 시험 30%</p><p>자극 첩포 시험 평균 0.00</p><div class="review">pH 9</div><script>pH 10</script>'};
test('real formula hash, amounts and separate condition hints remain unpublished',()=>{
 const r=collect(base);
 assert.equal(r.formulaHash,evidence.formulaHash);
 assert.ok(r.labels.includes('세라마이드엔피(101.8ppm)'));
 assert.deepEqual(r.amountHints,['판테놀 2%']);
 assert.deepEqual(r.phHints,['pH 5.5 ± 0.5']);
 assert.equal(r.studyHints.length,2);
 assert.deepEqual(r.studyHints[0].numericHints,['20명','24시간','30%']);
 assert.equal(r.studyHints[1].methodHint,'patch');
 assert.equal(r.rankingEffect,'none');
 assert.equal(r.status,'review_required');
 assert.ok(!JSON.stringify(r).includes('성인'));
});
test('stale, incomplete, overseas and changed identities cannot attach a hash',()=>{
 for(const row of [{result:null},{formula:null},{result:{...base.result,formulaChanged:true}},
  {formula:{...formula,volume:'99ml'}},{result:{...base.result,ingredients:['정제수']}}])
  assert.equal(collect({...base,...row}).formulaHash,null);
 assert.equal(collect({...base,product:{...base.product,sourceMarket:'US'}}),null);
 assert.equal(collect({...base,html:'<div id="review">pH 7</div>',result:null}),null);
});
