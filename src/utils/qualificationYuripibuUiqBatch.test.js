/** @jest-environment node */
import {fingerprint,evaluateBatch} from "../../scripts/qualification/evaluate.mjs";
import {mergeEvidence} from "../../scripts/qualification/mergeEvidence.mjs";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
import batch from "../../scripts/qualification/evidence-batches/yuripibu85-119-uiq834-20261217-1252.json";
import evidence from "../data/catalogQualificationEvidence.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import alternate from "../data/basicCareAlternateEvidence.json";
import registry from "../data/basicCareRecommendationApprovals.json";
import reviews from "../../scripts/qualification/basic-care-category-reviews.json";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import listedSources from "../data/listedFormulaSources.json";
import qualificationListings from "./qualificationListings";
import scopeCheck from "./getAdultFacialScopeIssue";
import {products} from "../data/products";
import {getProductById} from "./productCatalog";
import {getRoutineLookupProduct,getCanonicalRoutineProductId} from "./routineLookup";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import {getRecheckExperienceProducts} from "./recheckProductExperience";

// The Jest VM does not expose Node's structuredClone. The integrator's inputs
// are exclusively JSON ledgers; use a test-local JSON clone only in that VM.
const cloneDescriptor=Object.getOwnPropertyDescriptor(globalThis,"structuredClone");
beforeAll(()=>{
 if(typeof globalThis.structuredClone!=="function")Object.defineProperty(globalThis,"structuredClone",{configurable:true,writable:true,value:value=>JSON.parse(JSON.stringify(value))});
});
afterAll(()=>{
 if(cloneDescriptor)Object.defineProperty(globalThis,"structuredClone",cloneDescriptor);
 else delete globalThis.structuredClone;
});

test("Independent December 17 batch: actual integrator, evaluator and runtime proposal, no publication",async()=>{
 const ids=Object.keys(batch).sort(),listings=qualificationListings(base,expansion,retail,listedSources);
 const original=JSON.stringify({evidence,formulas,approvals,registry});
 const args={formulas,listings,fingerprint};
 const merged=mergeEvidence({...args,main:evidence,batches:[batch]});
 expect(merged.added.sort()).toEqual(ids);
 expect(merged.approvalEffect).toBe("none");
 expect(mergeEvidence({...args,main:merged.evidence,batches:[batch]}).duplicates).toEqual(ids);
 for(const key of Object.keys(evidence))expect(merged.evidence[key]).toEqual(evidence[key]);
 const evalArgs={listings,formulas,approvals,alternateEvidenceById:alternate,scopeCheck};
 const before=evaluateBatch({...evalArgs,evidenceById:evidence});
 const after=evaluateBatch({...evalArgs,evidenceById:merged.evidence});
 const byId=new Map(before.map(x=>[x.lookupId,x]));
 for(const x of after)if(!ids.includes(x.lookupId))expect(x).toEqual(byId.get(x.lookupId));
 const now=Date.parse("2026-12-17T04:00:00Z");
 const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const norm=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
 const occupiedCheck=(key,f)=>{const resolved=getRoutineLookupProduct(key),canonical=getCanonicalRoutineProductId(key);return Boolean(getProductById(key)||!resolved||String(resolved.id)!==key||(canonical!=null&&String(canonical)!==key)||products.some(x=>norm(x.name)===norm(f.name)&&norm(x.volume)===norm(f.volume)));};
 const select=(records,evidenceData=merged.evidence,extra={})=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now,evidenceData,...extra});
 const selectTarget=(records,band)=>selectReviewedBasicCare({inputs:{...inputs,context:{...inputs.context,level:({dry:3,balanced:5,oily:8})[band],mainConcern:band==="oily"?"oiliness":"none"}},confirmation:{...confirmation,dry:band==="dry"},records,fingerprint,now,evidenceData:merged.evidence});
 const experienceCheck=async(p,f)=>{const used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});return used.length===1&&used[0].id===p.id&&used[0].volume===f.volume&&!!used[0].catalogFormula&&fingerprint(used[0].catalogFormula)===p.formulaHash;};
 const result=await proposeBasicCareApprovals({registry,formulas,evidenceById:merged.evidence,strictApprovals:approvals,categoryReviews:reviews,alternateEvidenceById:alternate,occupiedCheck,select,selectTarget,experienceCheck,now});
 expect(result.registry.records.slice(0,registry.records.length)).toEqual(registry.records);
 const old=await select(registry.records,evidence),next=await select(result.registry.records);
 expect(old.every(x=>next.some(y=>y.id===x.id&&y.formulaHash===x.formulaHash))).toBe(true);
 expect(await select(result.registry.records,merged.evidence,{confirmation:{...confirmation,sensitive:true}})).toEqual([]);
 for(const p of result.added.filter(x=>ids.includes(x.lookupId))){expect(p.hydrationLevel).toBeNull();expect(p.texture).toBeNull();expect(p.sensitivitySafe).toBe(false);}
 expect(JSON.stringify({evidence,formulas,approvals,registry})).toBe(original);
 console.log("DEC17_YURIPIBU_UIQ_BATCH "+JSON.stringify({ids,strict:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps})),basicProposals:result.added.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,name:x.name,formulaHash:x.formulaHash})),blocked:result.blocked.filter(x=>ids.includes(x.lookupId)),needsEvidence:result.needsEvidence.filter(x=>ids.includes(x.lookupId)),approvalEffect:"proposal_only",productionEffect:"none"}));
});
