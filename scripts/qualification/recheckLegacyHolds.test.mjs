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
