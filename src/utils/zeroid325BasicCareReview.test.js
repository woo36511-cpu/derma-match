import {createHash} from "crypto";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
import registry from "../data/basicCareRecommendationApprovals.json";
import baseListings from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import listedSources from "../data/listedFormulaSources.json";
import qualificationListings from "./qualificationListings";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidence from "../data/catalogQualificationEvidence.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import reviews from "../../scripts/qualification/basic-care-category-reviews.json";
import alternateEvidence from "../data/basicCareAlternateEvidence.json";
import {products} from "../data/products";
import {getProductById} from "./productCatalog";
import {getRoutineLookupProduct,getCanonicalRoutineProductId} from "./routineLookup";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import {getRecheckExperienceProducts} from "./recheckProductExperience";
const id="lookup:zeroid:325";
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const norm=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
test("ZEROID 325: exact current proposal after verified recheck, no historical numeric profile",async()=>{
 const now=Date.now(),before=JSON.stringify({registry,formulas,evidence,approvals});
 const record=registry.records.find(p=>p.lookupId===id);
 expect(registry.records.filter(p=>p.lookupId===id)).toHaveLength(1);
 expect(createHash("sha256").update(JSON.stringify(record)).digest("hex")).toBe("97d4daae060854495640f4a7796c3a6d710f1f3aa129c6c01836761d0b8b4f82");
 expect(record.formulaHash).toBe(await fingerprint(formulas[id]));
 expect(record).toMatchObject({volume:"240ml",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false,scope:"general_adult_daily_formula_rinse_off"});
 expect(approvals.some(p=>p.lookupId===id)).toBe(false);
 const select=records=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now});
 const selectTarget=(records,band)=>selectReviewedBasicCare({inputs:{...inputs,context:{...inputs.context,level:({dry:3,balanced:5,oily:8})[band],mainConcern:band==="oily"?"oiliness":"none"}},confirmation:{...confirmation,dry:band==="dry"},records,fingerprint,now});
 const occupiedCheck=(key,f)=>{
  const resolved=getRoutineLookupProduct(key),canonical=getCanonicalRoutineProductId(key);
  return Boolean(getProductById(key)||!resolved||String(resolved.id)!==key||(canonical!=null&&String(canonical)!==key)||products.some(x=>norm(x.name)===norm(f.name)&&norm(x.volume)===norm(f.volume)));
 };
 const experienceCheck=async(p,f)=>{
  const used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});
  const never=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"never_used"}});
  return used.length===1&&used[0].id===p.id&&used[0].volume===f.volume&&!!used[0].catalogFormula&&await fingerprint(used[0].catalogFormula)===p.formulaHash&&never.length===0;
 };
 const experienceUnavailableCheck=async p=>{const used=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"consistent"}});return used.length===1&&!used[0].experienceLookupId&&!used[0].catalogFormula;};
 const prior={...registry,records:registry.records.filter(p=>p.lookupId!==id)};
 const replay=await proposeBasicCareApprovals({registry:prior,formulas,evidenceById:evidence,strictApprovals:approvals,categoryReviews:reviews,alternateEvidenceById:alternateEvidence,occupiedCheck,select,selectTarget,experienceCheck,experienceUnavailableCheck,now,allowPractical:true,allowDailyMinimum:true,listings:qualificationListings(baseListings,expansion,retail,listedSources),occupiedProducts:products});
 expect(replay.added.filter(p=>p.lookupId===id)).toEqual([record]);
 expect(replay.registry.records.slice(0,prior.records.length)).toEqual(prior.records);
 for(const band of ["dry","balanced","oily"]){
  const previous=await selectTarget(prior.records,band);
  const current=await selectTarget(registry.records,band);
  expect(previous.every(p=>current.some(q=>q.id===p.id&&q.formulaHash===p.formulaHash))).toBe(true);
  const candidate=current.find(p=>p.id===id&&p.formulaHash===record.formulaHash);
  expect(candidate).toBeDefined();
  expect(candidate).toMatchObject({hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  expect(await experienceCheck(candidate,formulas[id])||Boolean(record.dailyReview&&await experienceUnavailableCheck(candidate))).toBe(true);
 }
 for(const flag of ["priorProductReaction","sensitive","activeSkinProblem","irritated","barrierCompromised"]){
  expect((await selectReviewedBasicCare({inputs,confirmation:{...confirmation,[flag]:true},records:registry.records,fingerprint,now})).some(p=>p.id===id)).toBe(false);
 }
 expect(JSON.stringify({registry,formulas,evidence,approvals})).toBe(before);
 console.log("ZEROID_325_REVIEW_REPLAY "+JSON.stringify({id,formulaHash:record.formulaHash,approvalEffect:"proposal_only",productionEffect:"none"}));
});
