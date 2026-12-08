import fs from "fs";
import path from "path";
import {createHash} from "crypto";
import {buildPriorityQueue} from "../../scripts/qualification/approvalQueue.mjs";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
import registry from "../data/basicCareRecommendationApprovals.json";
import alternateEvidence from "../data/basicCareAlternateEvidence.json";
import factContract from "./basicCareEvidenceFacts";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidence from "../data/catalogQualificationEvidence.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import reviews from "../../scripts/qualification/basic-care-category-reviews.json";
import {products} from "../data/products";
import {getProductById} from "./productCatalog";
import {getRoutineLookupProduct,getCanonicalRoutineProductId} from "./routineLookup";
import {expandedBasicCareKnownBlocker} from "./basicCareSlotPolicy";
import {selectReviewedBasicCare,basicCareFormulaBlocker} from "./basicCareApprovedOptions";
import {getRecheckExperienceProducts} from "./recheckProductExperience";
import {relatedBasicCareApprovalConflict} from "./relatedBasicCareApprovalConflict";

const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const norm=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
test("actual catalog: append-only basic proposals pass real runtime and exact experience identity",async()=>{
 const now=Date.now(),before=JSON.stringify({registry,formulas,evidence,approvals,reviews,alternateEvidence});
 const select=records=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now});
 const occupiedCheck=(id,f)=>{
  const resolved=getRoutineLookupProduct(id),canonical=getCanonicalRoutineProductId(id);
  return Boolean(getProductById(id)||!resolved||String(resolved.id)!==id||(canonical!=null&&String(canonical)!==id)||products.some(x=>norm(x.name)===norm(f.name)&&norm(x.volume)===norm(f.volume)));
 };
 const experienceCheck=async (p,f)=>{
  const used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});
  const never=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"never_used"}});
  return used.length===1&&used[0].id===p.id&&used[0].volume===f.volume&&!!used[0].catalogFormula&&await fingerprint(used[0].catalogFormula)===p.formulaHash&&never.length===0;
 };
 const result=await proposeBasicCareApprovals({registry,formulas,evidenceById:evidence,strictApprovals:approvals,categoryReviews:reviews,alternateEvidenceById:alternateEvidence,occupiedCheck,select,experienceCheck,now});
 expect(result.registry.records.slice(0,registry.records.length)).toEqual(registry.records);
 expect(JSON.stringify({registry,formulas,evidence,approvals,reviews,alternateEvidence})).toBe(before);
 const old=await select(registry.records),after=await select(result.registry.records);
 expect(old.every(p=>after.some(q=>q.id===p.id&&q.formulaHash===p.formulaHash))).toBe(true);
 for(const p of result.added){expect(after.some(q=>q.id===p.lookupId&&q.formulaHash===p.formulaHash)).toBe(true);expect(p.sensitivitySafe).toBe(false);expect(p.hydrationLevel).toBeNull();}
 expect(await selectReviewedBasicCare({inputs,confirmation:{...confirmation,sensitive:true},records:result.registry.records,fingerprint,now})).toEqual([]);
 // Report actual resolver-filtered candidates, not another name-based catalog estimate.
 const knownBlockers={};
 const relatedBlocker=(id,f)=>relatedBasicCareApprovalConflict({lookupId:id,formula:f,listing:getRoutineLookupProduct(id),approvals,formulas});
 for(const x of result.needsEvidence){
  const id=x.lookupId,f=formulas[id],e=evidence[id];
  const resolved=factContract.resolveBasicCareFacts({id,formula:f,hash:await fingerprint(f),evidence:e,alternate:alternateEvidence[id],now});
  const slot=x.category==="moisturizer"?"cream":x.category;
  const reason=relatedBlocker(id,f)??basicCareFormulaBlocker(f,slot)??expandedBasicCareKnownBlocker({slot,formula:f,evidence:{...e,facts:resolved.facts,observations:resolved.observations},directions:resolved.facts.useDirections?.value});
  if(reason)knownBlockers[id]=reason;
 }
 const groups=buildPriorityQueue(result,formulas,12,knownBlockers);
 expect(groups.every(g=>g.pending===g.actionable+g.deferredCount&&g.next.every(x=>!knownBlockers[x.lookupId]))).toBe(true);
 const creams=groups.find(g=>g.category==="moisturizer");
 expect(creams.deferred.every(x=>knownBlockers[x.lookupId]===x.reason)).toBe(true);
 expect(creams.next.every(x=>basicCareFormulaBlocker(formulas[x.lookupId],"cream")===null&&!relatedBlocker(x.lookupId,formulas[x.lookupId]))).toBe(true);
 // The actual 500ml SKU must not jump the queue past its held 200ml sibling.
 const relatedId="lookup:bioderma:1301";
 const relatedReason=relatedBlocker(relatedId,formulas[relatedId]);
 const expectedRelatedReason=result.needsEvidence.some(x=>x.lookupId===relatedId)&&relatedReason?relatedReason:undefined;
 expect(creams.deferred.find(x=>x.lookupId===relatedId)?.reason).toBe(expectedRelatedReason);
 expect(Boolean(expectedRelatedReason&&creams.next.some(x=>x.lookupId===relatedId))).toBe(false);
 const knownCases=["lookup:bioderma:1263","lookup:bioderma:1329","lookup:numbuzin:20","lookup:bioderma:1433","lookup:manyo:1867"].filter(id=>result.needsEvidence.some(x=>x.lookupId===id));
 expect(knownCases.filter(id=>!knownBlockers[id])).toEqual([]);
 console.log("BASIC_CARE_PRIORITY_QUEUE "+JSON.stringify(groups));
 // Distinguish missing review work from an actual safety/identity exclusion.
 // Audit only: no review flags or approval profiles are manufactured.
 const reviewWork=result.needsEvidence.filter(x=>x.missing.length===1&&x.missing[0]==="explicit_category_safety_review").map(x=>({id:x.lookupId,name:formulas[x.lookupId]?.name,category:x.category,reason:knownBlockers[x.lookupId]??"review_required"}));
 const runtimeRejected=result.blocked.filter(x=>x.reason==="runtime_eligibility_rejected").map(x=>{
  const id=x.lookupId,f=formulas[id],listing=getRoutineLookupProduct(id),slot=f.category==="moisturizer"?"cream":f.category;
  return {id,name:f.name,category:f.category,resolvedId:listing?.id??null,relatedHold:relatedBlocker(id,f),formulaGate:basicCareFormulaBlocker(f,slot),expandedGate:expandedBasicCareKnownBlocker({slot,formula:f,evidence:evidence[id],directions:evidence[id]?.facts?.useDirections?.value})};
 });
 console.log("BASIC_CARE_REVIEW_WORK "+JSON.stringify({reviewWork,runtimeRejected,blockedReasons:result.blocked.reduce((out,row)=>{out[row.reason]=(out[row.reason]??0)+1;return out;},{})}));

 result.priorityQueue=groups;
 // Count actual field grades from the shared contract, never convert partial
 // evidence or fixture tests into production approvals.
 const grades={},gaps={};
 for(const [id,f] of Object.entries(formulas)){
  const c=grades[f.category]??={verifiedIds:0,S:0,A:0,B:0,C:0,D:0,limitedDescriptions:0,conflicts:0,sourceReviewPending:0};
  c.verifiedIds++;
  const resolved=factContract.resolveBasicCareFacts({id,formula:f,hash:await fingerprint(f),evidence:evidence[id],alternate:alternateEvidence[id],now});
  for(const items of Object.values(resolved.graded.fields))for(const x of items){c[x.tier]++;if(x.use==="limited_product_description"||x.link==="product_only")c.limitedDescriptions++;}
  if(["canonical_identity_mismatch","declared_formula_conflict","existing_fact_conflict"].includes(resolved.reason)||resolved.graded.conflicts.length)c.conflicts++;
  if(resolved.reason==="source_review_pending")c.sourceReviewPending++;
 }
 for(const x of result.needsEvidence){const g=gaps[x.category]??={};for(const field of x.missing)g[field]=(g[field]??0)+1;}
 const comparisons=await selectReviewedBasicCare({inputs:{...inputs,context:{...inputs.context,careNeeds:{lightTextureNeed:8}}},confirmation,records:result.registry.records,fingerprint,now});
 expect(new Set(comparisons.map(x=>x.id)).size).toBe(comparisons.length);
 expect(comparisons.map(x=>x.id).sort()).toEqual(after.map(x=>x.id).sort());
 for(const p of comparisons){
  expect(await experienceCheck(p,formulas[p.id])).toBe(true);
  expect(p.hydrationLevel).toBeNull();expect(p.texture).toBeNull();expect(p.sensitivitySafe).toBe(false);
  expect(p.comparison!=="description_matches_preference"||p.manufacturerFinish==="light").toBe(true);
 }
 const gradeAudit={grades,gaps,existingEligible:old.map(x=>x.id),proposed:result.added.map(x=>x.lookupId),comparison:comparisons.map(x=>({id:x.id,slot:x.slot,comparison:x.comparison,evidenceGrades:x.evidenceGrades})),mainApprovalEffect:"none",productionEffect:"none"};
 console.log("FIELD_EVIDENCE_INTEGRATED_AUDIT "+JSON.stringify(gradeAudit));
 result.fieldEvidenceAudit=gradeAudit;
 const output=process.env.BASIC_CARE_PROPOSAL_PATH;
 console.log("BASIC_CARE_APPROVAL_PROPOSAL "+JSON.stringify({added:result.added.map(x=>({id:x.lookupId,name:x.name,formulaHash:x.formulaHash})),blocked:result.blocked.length,needsEvidence:result.needsEvidence.length,existing:old.length}));
 if(output){const resolved=path.resolve(output),relative=path.relative(process.cwd(),resolved);if(!relative.startsWith(".."+path.sep)||path.isAbsolute(relative))throw Error("Output must be outside checkout");fs.writeFileSync(resolved,JSON.stringify(result,null,2)+"\n",{flag:"wx"});}
});
test("synthetic reviewed facts open a proposal only after runtime and experience checks",async()=>{
 const id="lookup:fixture:basic",sourceUrl="https://example.com/basic",checkedAt="2026-12-05",now=Date.parse("2026-12-06T12:00:00Z");
 const f={name:"기본 보습 크림",category:"moisturizer",volume:"50ml",sourceUrl,checkedAt,ingredients:["정제수","글리세린","스쿠알란"],hydrationSignal:true};
 const h=await fingerprint(f),fact=value=>({value,quote:"synthetic fixture",sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt});
 const e={lookupId:id,formulaHash:h,facts:{facialUse:fact("face"),useDirections:fact("얼굴에 펴 바름"),role:fact("hydration")}};
 const args={registry:{records:[]},formulas:{[id]:f},evidenceById:{[id]:e},occupiedCheck:()=>false,select:async records=>records.map(x=>({...x,id:x.lookupId})),experienceCheck:async()=>true,now};
 const result=await proposeBasicCareApprovals(args);expect(result.added).toHaveLength(1);
 expect((await proposeBasicCareApprovals({...args,registry:result.registry})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,select:async()=>[]})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,experienceCheck:async()=>false})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,occupiedCheck:()=>true})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,evidenceById:{[id]:{...e,formulaHash:"stale"}}})).added).toHaveLength(0);
 const toner={...f,category:"toner"},th=await fingerprint(toner);
 const tArgs={...args,formulas:{[id]:toner},evidenceById:{[id]:{...e,formulaHash:th}}};
 expect((await proposeBasicCareApprovals(tArgs)).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...tArgs,categoryReviews:{[id]:{lookupId:id,formulaHash:th,sourceUrl,reviewedAt:checkedAt,ordinaryUseConfirmed:true,unresolvedCautions:false,format:"leave_on",rinseOff:false,reviewNote:"Synthetic test only"}}})).added).toHaveLength(1);
});

test("published Manyo milk proposal equals actual planner output and retains exact experience identity",async()=>{
 const id="lookup:manyo:1000000395",f=formulas[id],now=Date.now(),record=registry.records.find(x=>x.lookupId===id);
 expect(record).toBeDefined();
 const previous={...registry,records:registry.records.filter(x=>x.lookupId!==id)};
 const select=records=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now});
 const occupiedCheck=(key,formula)=>{const resolved=getRoutineLookupProduct(key),canonical=getCanonicalRoutineProductId(key);return Boolean(getProductById(key)||!resolved||String(resolved.id)!==key||(canonical!=null&&String(canonical)!==key)||products.some(x=>norm(x.name)===norm(formula.name)&&norm(x.volume)===norm(formula.volume)));};
 const experienceCheck=async (p,formula)=>{const used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});const never=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"never_used"}});return used.length===1&&used[0].id===p.id&&used[0].volume===formula.volume&&!!used[0].catalogFormula&&await fingerprint(used[0].catalogFormula)===p.formulaHash&&never.length===0;};
 const result=await proposeBasicCareApprovals({registry:previous,formulas,evidenceById:evidence,strictApprovals:approvals,categoryReviews:reviews,alternateEvidenceById:alternateEvidence,occupiedCheck,select,experienceCheck,now});
 expect(result.added.find(x=>x.lookupId===id)).toEqual(record);
 const before=await select(previous.records),after=await select(registry.records),p=after.find(x=>x.id===id);
 expect(p).toMatchObject({slot:"cleanser",formulaHash:await fingerprint(f),hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(before.every(x=>after.some(y=>y.id===x.id&&y.formulaHash===x.formulaHash))).toBe(true);
 expect(await experienceCheck(p,f)).toBe(true);
 expect(await selectReviewedBasicCare({inputs,confirmation:{...confirmation,sensitive:true},records:registry.records,fingerprint,now})).toEqual([]);
});
