import { createHash } from "node:crypto";
import { fingerprint } from "../../scripts/qualification/evaluate.mjs";
import { recheckLegacyHolds } from "../../scripts/qualification/recheckLegacyHolds.mjs";
import batch from "../../scripts/qualification/restoration-history/20261226-six-daily-basic-restoration-proposal.json";
import { selectReviewedBasicCare } from "./basicCareApprovedOptions";
import { getRecheckExperienceProducts } from "./recheckProductExperience";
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
import registry from "../data/basicCareRecommendationApprovals.json";

test("six exact historical CI records reproduce on current inputs without publishing a hold release", async () => {
 const {records}=batch, now=Date.now();
 expect(createHash("sha256").update(JSON.stringify(records)).digest("hex")).toBe(batch.sourceArtifactRecordsSha256);
 expect(records.map(r=>r.legacyRestoration.existingId)).toEqual([108,109,117,118,119,120]);
 const before=JSON.stringify({approvals,formulas,evidenceById,registry});
 const listings=qualificationListings(base,expansion,retail,sources);
 const result=recheckLegacyHolds({listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck:getAdultFacialScopeIssue,allowDailyMinimum:true,now});
 for(const r of records){
  expect(fingerprint(formulas[r.lookupId])).toBe(r.formulaHash);
  const old=approvals.find(x=>x.lookupId===r.lookupId);
  expect(old.id).toBe(r.legacyRestoration.existingId);
  expect(old.catalogAudit).toEqual(r.legacyRestoration.previousAudit);
  expect(old.catalogAudit.status).toBe("recheck_hold");
  expect(registry.records.some(x=>x.lookupId===r.lookupId||x.legacyRestoration?.existingId===old.id)).toBe(false);
  expect(result.basicRestorationReviews.find(x=>x.lookupId===r.lookupId)?.record).toEqual(r);
 }
 const proposed=[...registry.records,...records];
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const run=(level,extra={})=>selectReviewedBasicCare({records:proposed,now,fingerprint:async f=>fingerprint(f),
  inputs:{safety:{blocked:false},context:{level,isSensitive:false,troubleScore:0,mainConcern:level===8?"oiliness":"dehydration",careNeeds:{}},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}},
  confirmation:{...confirmation,dry:level===3,...extra}});
 for(const level of [3,5,8]){
  const rows=await run(level);
  for(const r of records){
   const matches=rows.filter(x=>x.id===r.legacyRestoration.existingId);
   expect(matches).toHaveLength(1);
   expect(matches[0]).toMatchObject({lookupId:r.lookupId,formulaHash:r.formulaHash,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  }
 }
 expect(await run(3,{sensitive:true})).toEqual([]);
 expect(await run(3,{priorProductReaction:true})).toEqual([]);
 expect(await run(3,{activeSkinProblem:true})).toEqual([]);
 for(const r of records){
  const n=r.legacyRestoration.existingId;
  const ref=getRecheckExperienceProducts([{id:n}],[],{[n]:{status:"consistent"}}).find(x=>x.id===String(n));
  expect(ref?.experienceLookupId).toBe(r.lookupId);
  expect(fingerprint(ref.catalogFormula)).toBe(r.formulaHash);
 }
 expect(JSON.stringify({approvals,formulas,evidenceById,registry})).toBe(before);
 console.log("SIX_LEGACY_DAILY_BATCH_REVIEW "+JSON.stringify({validated:records.map(r=>({id:r.legacyRestoration.existingId,lookupId:r.lookupId,formulaHash:r.formulaHash})),approvalEffect:"proposal_only",productionEffect:"none"}));
},60000);
