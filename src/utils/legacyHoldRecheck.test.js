import {fingerprint} from "../../scripts/qualification/evaluate.mjs";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import {getRecheckExperienceProducts} from "./recheckProductExperience";
import {recheckLegacyHolds} from "../../scripts/qualification/recheckLegacyHolds.mjs";
import {proposeApprovals} from "../../scripts/qualification/proposeApprovals.mjs";
import {qualifyCatalogProducts} from "./catalogQualification";
import {getProductEvidenceStatus} from "./productEvidence";
import {isProductAllowedForContext} from "./productCatalog";
import {getRoutineLookupProduct} from "./routineLookup";
import {getRankedProductCandidates} from "./routineRecommendation";
import previous1391 from "../../scripts/qualification/restoration-history/20261212-bioderma1391-previous-profile.json";
import qualificationListings from "./qualificationListings";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import approvals from "../data/catalogRecommendationApprovals.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidenceById from "../data/catalogQualificationEvidence.json";
import alternateEvidenceById from "../data/basicCareAlternateEvidence.json";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import sources from "../data/listedFormulaSources.json";
import batch from "../../scripts/qualification/evidence-batches/20261212-bioderma1391-ordinary-recheck.json";
import {products} from "../data/products";
import {reviewedSunscreen} from "../data/reviewedSunscreen";
import basicRegistry from "../data/basicCareRecommendationApprovals.json";
const listings=qualificationListings(base,expansion,retail,sources);
const safe={level:3,isSensitive:false,troubleScore:0,mainConcern:"dehydration",careNeeds:{}};
const eligibleCheck=p=>{const [x]=qualifyCatalogProducts([p],listings,formulas);return !!x&&getProductEvidenceStatus(x).eligible&&isProductAllowedForContext(x,p.category,safe)&&!isProductAllowedForContext(x,p.category,{...safe,isSensitive:true})&&!isProductAllowedForContext(x,p.category,{...safe,troubleScore:1})&&!isProductAllowedForContext(x,p.category,{...safe,level:8});};
test("actual legacy hold reevaluation, independent official evidence and ID-preserving restoration proposal",()=>{
 const before=JSON.stringify({approvals,formulas,evidenceById});
 const id="lookup:bioderma:1391",old=previous1391;
 const priorApprovals=approvals.map(p=>p.lookupId===id?old:p);
 expect(evidenceById[id].formulaHash).toBe(batch[id].formulaHash);
 for(const [key,fact] of Object.entries(batch[id].facts))expect(evidenceById[id].facts[key]).toEqual(fact);
 const args={listings,formulas,approvals:priorApprovals,evidenceById,alternateEvidenceById,scopeCheck:getAdultFacialScopeIssue,eligibleCheck};
 const result=recheckLegacyHolds(args);
 expect(result.results).toHaveLength(priorApprovals.filter(p=>p.catalogAudit?.status==="recheck_hold").length);
 expect(result.proposed.every(x=>x.profile.id===x.previous.id&&x.profile.lookupId===x.previous.lookupId)).toBe(true);
 const candidate=result.proposed.find(x=>x.lookupId===id);
 expect(candidate).toBeDefined();expect(candidate.profile.id).toBe(old.id);
 expect(approvals.find(p=>p.lookupId===id)).toEqual(candidate.profile);
 expect(products.find(p=>p.id===old.id)?.legacyLookupIds).toContain(id);
 expect(getRankedProductCandidates("cream",3,safe).map(p=>p.id)).toContain(old.id);
 expect(getRankedProductCandidates("cream",8,{...safe,level:8}).map(p=>p.id)).not.toContain(old.id);
 expect(getRankedProductCandidates("cream",3,{...safe,isSensitive:true}).map(p=>p.id)).not.toContain(old.id);
 expect(getRoutineLookupProduct(id)).toBeDefined();
 const after=approvals.map(p=>result.proposed.find(x=>x.lookupId===p.lookupId)?.profile??p);
 const fresh=proposeApprovals({listings,formulas,approvals:after,evidenceById,alternateEvidenceById,scopeCheck:getAdultFacialScopeIssue,eligibleCheck,occupiedProducts:[...products,reviewedSunscreen],basicRecords:basicRegistry.records});
 expect(fresh.added.some(p=>p.lookupId==="lookup:bioderma:1301")).toBe(false);
 expect(JSON.stringify({approvals,formulas,evidenceById})).toBe(before);
 console.log("LEGACY_RECHECK_ACTUAL "+JSON.stringify({counts:result.counts,results:result.results,restorationProposals:result.proposed.map(x=>({lookupId:x.lookupId,existingId:x.existingId,scope:x.profile.recommendationScope})),newAfterSimulatedRestoration:fresh.added.map(p=>p.lookupId),approvalEffect:"proposal_only"}));
});

test("actual 1475 remains evidence-missing, synthetic face-use record can restore the same numeric ID only in limited basic care",async()=>{
 const id="lookup:bioderma:1475",old=approvals.find(a=>a.lookupId===id),e=evidenceById[id];
 // Evaluate at or after the actual formula verification, never against future-dated evidence.
 const historicalNow=Date.parse("2026-12-20T12:00:00Z");
 const formulaCheckedAt=Date.parse(formulas[id].checkedAt);
 expect(Number.isFinite(formulaCheckedAt)).toBe(true);
 const now=Math.max(historicalNow,formulaCheckedAt);
 // Test future-dated evidence unconditionally at a timestamp strictly before its verification.
 const future=recheckLegacyHolds({listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck:getAdultFacialScopeIssue,eligibleCheck,now:formulaCheckedAt-1});
 expect(future.results.find(x=>x.lookupId===id)).toMatchObject({status:"needs_policy_review",gaps:["formula_or_category_invalid"]});
 expect(future.basicRestorationReviews.some(x=>x.lookupId===id)).toBe(false);
 const args={listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck:getAdultFacialScopeIssue,eligibleCheck,now};
 const actual=recheckLegacyHolds(args);
 expect(actual.results.find(x=>x.lookupId===id)).toMatchObject({status:"needs_evidence",gaps:["official_face_use"],cautionIngredients:["향료"],functionalLabelStatus:"confirmed"});
 expect(actual.basicRestorationReviews.some(x=>x.lookupId===id)).toBe(false);
 // Hypothetical face fact is local to this test, never published.
 const hypothetical={...evidenceById,[id]:{...e,facts:{...e.facts,facialUse:{...e.facts.useDirections,value:"face",quote:"얼굴에 사용 (회귀 테스트 전용)"}}}};
 const simulated=recheckLegacyHolds({...args,evidenceById:hypothetical});
 expect(simulated.results.find(x=>x.lookupId===id).status).toBe("needs_basic_runtime_validation");
 const record=simulated.basicRestorationReviews.find(x=>x.lookupId===id).record;
 const inputs={safety:{blocked:false},context:safe,routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const options={inputs,confirmation,records:[record],listingData:listings,formulaData:formulas,evidenceData:hypothetical,alternateData:alternateEvidenceById,strictApprovals:approvals,fingerprint:async f=>fingerprint(f),now};
 const [p]=await selectReviewedBasicCare(options);
 expect(p).toMatchObject({id:old.id,lookupId:id,restoredExistingId:old.id,cautionIngredients:["향료"],hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(getRankedProductCandidates("serum",3,safe).map(p=>p.id)).not.toContain(old.id);
 expect(getRecheckExperienceProducts([{id:old.id,reaction:"comfortable"}],[],{[old.id]:{status:"consistent"}})[0]).toMatchObject({id:String(old.id),experienceLookupId:id});
 for(const extra of [
  {evidenceData:evidenceById},
  {evidenceData:{...hypothetical,[id]:{...hypothetical[id],observations:{...e.observations,confirmedAdverseReaction:true}}}},
  {confirmation:{...confirmation,sensitive:true}},
  {confirmation:{...confirmation,knownAllergies:["향료"]}},
  {inputs:{...inputs,context:{...safe,level:8}}},
  {inputs:{...inputs,context:{...safe,ownedProductIds:new Set([old.id])}}},
  {inputs:{...inputs,routineReview:{...inputs.routineReview,personalProductFeedback:{avoided:new Set([id])}}}},
  {records:[{...record,legacyRestoration:{...record.legacyRestoration,existingId:999}}]},
  {records:[{...record,legacyRestoration:{...record.legacyRestoration,previousAudit:{}}}]},
  {records:[record,record]}
 ])expect(await selectReviewedBasicCare({...options,...extra})).toEqual([]);
});

// Every real candidate must be validated against the unchanged live catalog;
// absence of candidates is not a publication event. This artifact is read-only.
test("current legacy basic restoration proposals pass runtime and experience identity before review",async()=>{
 const now=Date.now();
 const report=recheckLegacyHolds({listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck:getAdultFacialScopeIssue,eligibleCheck,allowDailyMinimum:true,now});
 const inputs={safety:{blocked:false},context:safe,routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const validated=[];
 for(const candidate of report.basicRestorationReviews){
  const {record,existingId,lookupId}=candidate;
  const existingBasic=basicRegistry.records.filter(x=>x.lookupId===lookupId);
  if(existingBasic.length>1||(existingBasic.length===1&&JSON.stringify(existingBasic[0])!==JSON.stringify(record)))continue;
  const records=existingBasic.length?basicRegistry.records:[...basicRegistry.records,record];
  const options={inputs,confirmation,records,fingerprint:async f=>fingerprint(f),now};
  const active=(await selectReviewedBasicCare(options)).find(x=>x.id===existingId&&x.lookupId===lookupId);
  if(!active)continue;
  expect(active).toMatchObject({hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  expect((await selectReviewedBasicCare({...options,confirmation:{...confirmation,sensitive:true}}))).toEqual([]);
  for(const level of (record.scope.startsWith("general_adult_daily_formula_")?[5,8]:[]))expect((await selectReviewedBasicCare({...options,inputs:{...inputs,context:{...inputs.context,level,mainConcern:level===8?"oiliness":"none"}},confirmation:{...confirmation,dry:false}})).some(x=>x.id===existingId)).toBe(true);
  const reference=getRecheckExperienceProducts([{id:existingId}],[],{[existingId]:{status:"consistent"}}).find(x=>x.id===String(existingId));
  expect(reference?.experienceLookupId).toBe(lookupId);
  expect(fingerprint(reference.catalogFormula)).toBe(record.formulaHash);
  validated.push(candidate);
 }
 if(process.env.LEGACY_BASIC_RESTORATION_PROPOSAL_PATH)require("fs").writeFileSync(process.env.LEGACY_BASIC_RESTORATION_PROPOSAL_PATH,JSON.stringify({validated,unvalidated:report.basicRestorationReviews.filter(x=>!validated.includes(x)).map(x=>x.lookupId),approvalEffect:"proposal_only",productionEffect:"none"},null,2)+"\n");
});
