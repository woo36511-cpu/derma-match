import test from 'node:test';
import assert from 'node:assert/strict';
import {fingerprint} from './evaluate.mjs';
import {recheckLegacyHolds} from './recheckLegacyHolds.mjs';
const now=Date.parse('2026-12-12T09:30:00Z'),id='lookup:fixture:hold',sourceUrl='https://example.test/1',checkedAt='2026-12-10';
const formula={name:'가상 보습 크림',category:'moisturizer',volume:'200ml',sourceUrl,checkedAt,ingredients:['정제수','글리세린','미네랄오일']};
const listing={id,name:formula.name,brand:'fixture',category:formula.category,volume:formula.volume,officialUrl:sourceUrl,sourceMarket:'KR'};
const old={id:42,lookupId:id,name:formula.name,brand:listing.brand,category:'cream',volume:formula.volume,link:sourceUrl,fullIngredients:formula.ingredients,catalogAudit:{status:'recheck_hold',formulaStatus:'domestic_official',remainingGaps:['same_formula_tolerability','same_version_review_sample']}};
const fact=(value,quote)=>({value,quote,sourceUrl,checkedAt,sourceType:'official_domestic_product_page',verification:'reviewed'});
const evidence={lookupId:id,formulaHash:fingerprint(formula),facts:{facialUse:fact('face','얼굴에 사용'),useDirections:fact('얼굴에 펴 바름','얼굴에 펴 바름'),role:fact('hydration','보습'),skinTarget:fact('dry','건성'),routineFormat:fact('leave_on','펴 바름'),precautions:fact('ordinary_use_precautions','이상 반응 시 사용 중단')}};
const args={listings:{products:[listing]},formulas:{[id]:formula},approvals:[old],evidenceById:{[id]:evidence},eligibleCheck:()=>true,now};
test('measurement-only legacy hold re-evaluates in limited ordinary context preserving ID and original audit',()=>{
 const before=JSON.stringify(args),r=recheckLegacyHolds(args);
 assert.equal(r.proposed.length,1);assert.equal(r.proposed[0].profile.id,42);assert.equal(r.proposed[0].profile.lookupId,id);
 assert.equal(r.proposed[0].profile.recommendationScope,'ordinary_target_limited');
 assert.equal(r.proposed[0].profile.texture,null);assert.equal(r.proposed[0].profile.sensitivitySafe,false);
 assert.deepEqual(r.proposed[0].profile.catalogAudit.legacyRecheck.previousAudit,old.catalogAudit);
 assert.equal(r.productionEffect,'none');assert.equal(JSON.stringify(args),before);
 assert.equal(recheckLegacyHolds({...args,eligibleCheck:undefined}).results[0].status,'needs_runtime_validation');
});
test('real or unknown safety holds, changed identity, conflict, missing safety and failed runtime cannot be waived',()=>{
 for(const v of [{...args,approvals:[{...old,catalogAudit:{...old.catalogAudit,remainingGaps:['confirmed_safety_issue']}}]},{...args,formulas:{[id]:{...formula,ingredients:['정제수','향료']}}},{...args,evidenceById:{[id]:{...evidence,observations:{unresolvedVersionConflict:true}}}},{...args,evidenceById:{[id]:{...evidence,observations:{confirmedAdverseReaction:true}}}},{...args,evidenceById:{[id]:{...evidence,facts:{...evidence.facts,precautions:null}}}},{...args,eligibleCheck:()=>false}]){
  assert.equal(recheckLegacyHolds(v).proposed.length,0);
 }
});

// The Node integrator owns the JSON clone/provenance checks; the React test
// separately exercises the actual runtime eligibility contract.
test('actual 1391 evidence batch is append-only and replays the native integrator',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {mergeEvidence}=await import('./mergeEvidence.mjs');
 const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [base,expansion,retail,sources,formulas,published]=await Promise.all(['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogQualificationEvidence'].map(read));
 const batch=JSON.parse(await readFile(new URL('./evidence-batches/20261212-bioderma1391-ordinary-recheck.json',import.meta.url),'utf8'));
 const id='lookup:bioderma:1391',original=structuredClone(published);
 for(const k of Object.keys(batch[id].facts))delete original[id].facts[k];
 const merged=mergeEvidence({main:original,batches:[batch],formulas,listings:qualificationListings(base,expansion,retail,sources),fingerprint});
 assert.deepEqual(merged.evidence,published);
 assert.deepEqual(merged.addedFacts.map(x=>x.field).sort(),Object.keys(batch[id].facts).sort());
});

test('formula-confirmed ordinary caution and label do not imply adverse effects or need numerical scores',()=>{
 const f={...formula,hydrationSignal:true,ingredients:[...formula.ingredients,'향료']};
 const historical={...old,fullIngredients:f.ingredients};
 const e={...evidence,formulaHash:fingerprint(f),observations:{functionalClaim:'주름개선 및 미백기능성 표시; 효과 수치 미확인',cautionSignal:'기존 검수 기록에 향료 표시; 실제 자극도 미확인'}};
 const a={...args,formulas:{[id]:f},approvals:[historical],evidenceById:{[id]:e}};
 const before=JSON.stringify(a),r=recheckLegacyHolds(a);
 assert.equal(r.results[0].status,'needs_basic_runtime_validation');
 assert.deepEqual(r.results[0].cautionIngredients,['향료']);
 assert.equal(r.proposed.length,0);
 const [proposal]=r.basicRestorationReviews;
 assert.equal(proposal.record.legacyRestoration.existingId,42);
 assert.deepEqual(proposal.record.legacyRestoration.previousAudit,historical.catalogAudit);
 assert.equal(proposal.record.hydrationLevel,null);assert.equal(proposal.record.texture,null);
 assert.equal(proposal.record.tolerability,'unconfirmed');assert.equal(proposal.record.sensitivitySafe,false);
 assert.equal(JSON.stringify(a),before);
 const check=next=>recheckLegacyHolds({...a,evidenceById:{[id]:next}});
 const {facialUse,...withoutFace}=e.facts;
 const missing=check({...e,facts:{...withoutFace,useDirections:fact('피부에 펴 바름','피부에 펴 바름')}});
 assert.equal(missing.results[0].status,'needs_evidence');
 assert.deepEqual(missing.results[0].gaps,['official_face_use']);
 for(const obs of [{confirmedAdverseReaction:true},{unresolvedVersionConflict:true}]) {
  const blocked=check({...e,observations:{...e.observations,...obs}});
  assert.equal(blocked.results[0].status,'hard_hold');assert.equal(blocked.basicRestorationReviews.length,0);
 }
 for(const cautionSignal of ['기존 검수 기록에 향료 표시; 실제 부작용 확인','기존 검수 기록에 에탄올 표시; 실제 자극도 미확인']){
  const unknown=check({...e,observations:{...e.observations,cautionSignal}});
  assert.equal(unknown.results[0].status,'needs_policy_review');assert.equal(unknown.basicRestorationReviews.length,0);
 }
});

test('reviewed alternative ingredient-only note syntax keeps exact current-formula ordinary warnings and mixed notes separate',async()=>{
 const {default:caution}=await import('../../src/utils/qualificationCautionReview.js');
 const {readFile}=await import('node:fs/promises');
 const actual=JSON.parse(await readFile(new URL('../../src/data/verifiedRoutineFormulas.json',import.meta.url),'utf8'));
 const cases=[
  ['lookup:etude:31586','변성알코올 표시; 농도·실제 내약성 미확인',['변성알코올']],
  ['lookup:etude:31573','변성알코올·에탄올 표시; 농도·실제 내약성 미확인',['변성알코올','에탄올']],
  ['lookup:etude:31585','향료·락틱애씨드 표시; 세정 후 당김/실측 pH 미확인',null],
  ['lookup:numbuzin:26','알파-알부틴·메틸다이아이소프로피온아마이드 등 기존 성분 개별 검토 유지; 효능/안전성 미확인',null],
 ];
 for(const [lookupId,cautionSignal,expected] of cases){
  const f=actual[lookupId];assert.ok(f,lookupId);
  const result=caution.classifyCautionNotes({formula:f,evidence:{observations:{cautionSignal}}});
  assert.equal(result.status,expected?'ordinary_warning':'unresolved_review',lookupId);
  assert.deepEqual([...result.ingredients].sort(),[...(expected??[])].sort(),lookupId);
 }
 const f={...formula,hydrationSignal:true,ingredients:[...formula.ingredients,'변성알코올','에탄올']};
 const a={...args,formulas:{[id]:f},approvals:[{...old,fullIngredients:f.ingredients}]};
 const e={...evidence,formulaHash:fingerprint(f),observations:{cautionSignal:'변성알코올·에탄올 표시; 농도·실제 내약성 미확인'}};
 const restored=recheckLegacyHolds({...a,evidenceById:{[id]:e}});
 assert.equal(restored.results[0].status,'needs_basic_runtime_validation');
 assert.equal(restored.proposed.length,0);
 assert.equal(restored.basicRestorationReviews[0].record.tolerability,'unconfirmed');
 assert.equal(restored.basicRestorationReviews[0].record.sensitivitySafe,false);
 for(const cautionSignal of ['변성알코올·향료 표시; 농도·실제 내약성 미확인','변성알코올 표시; 실제 부작용 확인','변성알코올 표시; 농도·실제 내약성 미확인; 이상 반응 발생','변성알코올·락틱애씨드 표시; 농도·실제 내약성 미확인']){
  const v={...e,observations:{cautionSignal}};
  const result=recheckLegacyHolds({...a,evidenceById:{[id]:v}});
  assert.equal(result.results[0].status,'needs_policy_review');assert.equal(result.basicRestorationReviews.length,0);
 }
 const adverse={...e,observations:{...e.observations,confirmedAdverseReaction:true}};
 assert.equal(recheckLegacyHolds({...a,evidenceById:{[id]:adverse}}).results[0].status,'hard_hold');
});
