import {createHash} from "crypto";
import contract from "./basicCareEvidenceFacts";
import pending from "../data/basicCareAlternateEvidence.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import canonical from "../data/catalogQualificationEvidence.json";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
const now=Date.parse("2026-12-06T12:00:00Z"),checkedAt="2026-12-06";
const hashOf=f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const id="lookup:fixture:alternate",sourceUrl="https://example.com/brand",canonicalUrl="https://example.com/sku";
const f={name:"테스트 보습 크림",category:"moisturizer",volume:"50ml",sourceUrl:canonicalUrl,checkedAt,ingredients:["정제수","글리세린","스쿠알란"],hydrationSignal:true};
const hash=hashOf(f),sourceType="responsible_seller_store";
const fact=(value,quote)=>({value,quote,sourceUrl,sourceType,verification:"reviewed",checkedAt});
const row={status:"reviewed",lookupId:id,formulaHash:hash,canonicalUrl,name:f.name,volume:f.volume,category:f.category,market:"KR",sourceType,sourceUrl,authorityProofUrl:"https://example.com/operator",identityProofUrl:"https://example.com/mapping",authorityProof:"synthetic authority fixture",identityProof:"synthetic identity fixture",manufacturer:"fixture",responsibleSeller:"fixture",observedSku:"fixture",directAccessVerified:true,sameDomesticSkuVerified:true,displayedFormulaHash:hash,unresolvedVersionConflict:false,checkedAt,functionalStatus:"none",ordinaryUseReviewed:true,unresolvedCautions:false,cautionReview:"synthetic review fixture",facts:{facialUse:fact("face","fixture face"),useDirections:fact("얼굴에 펴 바름","fixture use"),role:fact("hydration","fixture hydration")}};
test("pending actual source rows cannot create facts even when formula hash matches",()=>{
 for(const [lookupId,alternate] of Object.entries(pending)){
 const formula=formulas[lookupId];expect(hashOf(formula)).toBe(alternate.formulaHash);
 const r=contract.resolveBasicCareFacts({id:lookupId,formula,hash:hashOf(formula),evidence:canonical[lookupId],alternate,now});
 expect(r.alternateUsed).toBe(false);expect(r.reason).toBe("source_review_pending");
 }
});
test("reviewed alternate fact contract rejects stale, conflicting, unauthorized and unsafe records",()=>{
 const resolve=alternate=>contract.resolveBasicCareFacts({id,formula:f,hash,alternate,now});
 expect(resolve(row).alternateUsed).toBe(true);
 for(const bad of [{status:"pending"},{volume:"100ml"},{displayedFormulaHash:"different"},{directAccessVerified:false},{sameDomesticSkuVerified:false},{unresolvedVersionConflict:true},{sourceType:"review"},{authorityProof:""},{functionalStatus:"unknown"},{unresolvedCautions:true},{checkedAt:"2025-01-01"},{facts:{...row.facts,texture:fact("light","fixture")}}])expect(resolve({...row,...bad}).alternateUsed).toBe(false);
 const conflict={lookupId:id,formulaHash:hash,facts:{role:{value:"treatment",quote:"existing",sourceType:"official_domestic_product_page",sourceUrl:canonicalUrl,verification:"reviewed",checkedAt}}};
 expect(contract.resolveBasicCareFacts({id,formula:f,hash,evidence:conflict,alternate:row,now}).reason).toBe("existing_fact_conflict");
});
test("actual selector and planner share alternate evidence contract; no fake scores or sensitive recommendations",async()=>{
 const p={id,name:f.name,category:f.category,volume:f.volume,officialUrl:canonicalUrl,brand:"fixture"};
 const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const opts={inputs,confirmation,listingData:{products:[p]},formulaData:{[id]:f},evidenceData:{},alternateData:{[id]:row},strictApprovals:[],fingerprint:async()=>hash,resolveProduct:()=>p,catalogProduct:()=>undefined,now};
 const result=await proposeBasicCareApprovals({registry:{records:[]},formulas:{[id]:f},evidenceById:{},alternateEvidenceById:{[id]:row},occupiedCheck:()=>false,select:records=>selectReviewedBasicCare({...opts,records}),experienceCheck:async()=>true,now});
 expect(result.added).toHaveLength(1);expect(result.added[0]).toMatchObject({sourceClass:"reviewed_domestic_alternate_sources",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(await selectReviewedBasicCare({...opts,records:result.added,confirmation:{...confirmation,sensitive:true}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,alternateData:{}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).toEqual([]);
});
