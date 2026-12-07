import {createHash} from "crypto";
import contract from "./basicCareEvidenceFacts";
import pending from "../data/basicCareAlternateEvidence.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import canonical from "../data/catalogQualificationEvidence.json";
import {selectReviewedBasicCare,rankBasicCareOptions} from "./basicCareApprovedOptions";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
const now=Date.parse("2026-12-06T12:00:00Z"),checkedAt="2026-12-06";
const hashOf=f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const id="lookup:fixture:alternate",sourceUrl="https://example.com/brand",canonicalUrl="https://example.com/sku";
const f={name:"테스트 보습 크림",category:"moisturizer",volume:"50ml",sourceUrl:canonicalUrl,checkedAt,ingredients:["정제수","글리세린","스쿠알란"],hydrationSignal:true};
const hash=hashOf(f),sourceType="responsible_seller_store";
const fact=(value,quote)=>({value,quote,sourceUrl,sourceType,verification:"reviewed",checkedAt});
const row={status:"reviewed",lookupId:id,formulaHash:hash,canonicalUrl,name:f.name,volume:f.volume,category:f.category,market:"KR",sourceType,sourceUrl,authorityProofUrl:"https://example.com/operator",identityProofUrl:"https://example.com/mapping",authorityProof:"synthetic authority fixture",identityProof:"synthetic identity fixture",manufacturer:"fixture",responsibleSeller:"fixture",observedSku:"fixture",directAccessVerified:true,sameDomesticSkuVerified:true,displayedFormulaHash:hash,observedIngredients:[...f.ingredients],formulaProofUrl:"https://example.com/declaration",identityBasis:"official_sku_cross_reference",unresolvedVersionConflict:false,checkedAt,functionalStatus:"none",ordinaryUseReviewed:true,unresolvedCautions:false,cautionReview:"synthetic review fixture",facts:{facialUse:fact("face","fixture face"),useDirections:fact("얼굴에 펴 바름","fixture use"),role:fact("hydration","fixture hydration")}};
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
 expect(resolve(row).graded.fields.role[0]).toMatchObject({tier:"A",link:"declared_formula_match"});
 for(const bad of [{status:"pending"},{volume:"100ml"},{displayedFormulaHash:"different"},{directAccessVerified:false},{sameDomesticSkuVerified:false},{unresolvedVersionConflict:true},{sourceType:"review"},{authorityProof:""},{functionalStatus:"unknown"},{unresolvedCautions:true},{checkedAt:"2025-01-01"},{facts:{...row.facts,irritationMeasurement:fact("low","fixture")}}])expect(resolve({...row,...bad}).alternateUsed).toBe(false);
 const conflict={lookupId:id,formulaHash:hash,facts:{role:{value:"treatment",quote:"existing",sourceType:"official_domestic_product_page",sourceUrl:canonicalUrl,verification:"reviewed",checkedAt}}};
 expect(contract.resolveBasicCareFacts({id,formula:f,hash,evidence:conflict,alternate:row,now}).reason).toBe("existing_fact_conflict");
});
test("actual selector and planner share alternate evidence contract; no fake scores or sensitive recommendations",async()=>{
 const p={id,name:f.name,category:f.category,volume:f.volume,officialUrl:canonicalUrl,brand:"fixture"};
 const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const opts={inputs,confirmation,listingData:{products:[p]},formulaData:{[id]:f},evidenceData:{},alternateData:{[id]:row},strictApprovals:[],fingerprint:async()=>hash,resolveProduct:()=>p,catalogProduct:()=>undefined,now};
 const result=await proposeBasicCareApprovals({registry:{records:[]},formulas:{[id]:f},evidenceById:{},alternateEvidenceById:{[id]:row},occupiedCheck:()=>false,select:records=>selectReviewedBasicCare({...opts,records}),experienceCheck:async()=>true,now});
 expect(result.added).toHaveLength(1);expect(result.added[0].evidenceSources.every(x=>x.tier==="A"&&x.link==="declared_formula_match")).toBe(true);expect(result.added[0]).toMatchObject({sourceClass:"reviewed_domestic_alternate_sources",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(await selectReviewedBasicCare({...opts,records:result.added,confirmation:{...confirmation,sensitive:true}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,alternateData:{}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).toEqual([]);
});

test("SKU-only B can be retained as information but cannot fill a missing approval fact",()=>{
 const retailer={...row,status:"description_reviewed",sourceType:"retailer_product_description",displayedFormulaHash:undefined,observedIngredients:undefined,formulaProofUrl:undefined,authorityProof:undefined,authorityProofUrl:undefined,facts:Object.fromEntries(Object.entries(row.facts).map(([k,x])=>[k,{...x,sourceType:"retailer_product_description"}]))};
 const r=contract.resolveBasicCareFacts({id,formula:f,hash,alternate:retailer,now});
 expect(r.graded.fields.role[0]).toMatchObject({tier:"B",link:"product_only",use:"limited_product_description"});
 expect(r.facts).toEqual({});expect(r.alternateUsed).toBe(false);
 const reviewedRetailer={...row,sourceType:"authorized_retailer_disclosure",facts:Object.fromEntries(Object.entries(row.facts).map(([k,x])=>[k,{...x,sourceType:"authorized_retailer_disclosure"}]))};
 const b=contract.resolveBasicCareFacts({id,formula:f,hash,alternate:reviewedRetailer,now});
 expect(b.alternateUsed).toBe(true);expect(b.graded.fields.role[0]).toMatchObject({tier:"B",link:"declared_formula_match"});
 const noRaw=contract.resolveBasicCareFacts({id,formula:f,hash,alternate:{...reviewedRetailer,observedIngredients:undefined},now});
 expect(noRaw.alternateUsed).toBe(false);expect(noRaw.reason).toBe("declared_formula_unverified");
});
test("confirmed formula conflict holds an existing canonical recommendation; texture-only update preserves canonical approval",()=>{
 const e={lookupId:id,formulaHash:hash,facts:Object.fromEntries(Object.entries(row.facts).map(([k,x])=>[k,{...x,sourceUrl:canonicalUrl,sourceType:"official_domestic_product_page"}]))};
 const conflict=contract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate:{...row,observedIngredients:[...f.ingredients,"향료"]},now});
 expect(conflict.facts).toEqual({});expect(conflict.reason).toBe("declared_formula_conflict");
 const t=contract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate:{...row,facts:{texture:fact("light","fixture texture")}},now});
 expect(t.alternateUsed).toBe(false);expect(t.facts.texture.value).toBe("light");expect(t.graded.descriptive.texture.tier).toBe("A");
 const disagree=contract.resolveBasicCareFacts({id,formula:f,hash,evidence:{...e,facts:{...e.facts,texture:{...fact("rich","fixture official"),sourceUrl:canonicalUrl,sourceType:"official_domestic_product_page"}}},alternate:{...row,facts:{texture:fact("light","fixture texture")}},now});
 expect(disagree.facts.facialUse.value).toBe("face");expect(disagree.graded.conflicts).toContain("texture");expect(disagree.graded.descriptive.texture).toBeUndefined();
});
test("real selector rejects a B approval when its source declaration changes, while an exact reviewed B is a descriptive comparison only",async()=>{
 const p={id,name:f.name,category:f.category,volume:f.volume,officialUrl:canonicalUrl,brand:"fixture"};
 const b={...row,sourceType:"authorized_retailer_disclosure",facts:Object.fromEntries(Object.entries({...row.facts,texture:fact("light","fixture light")}).map(([k,x])=>[k,{...x,sourceType:"authorized_retailer_disclosure"}]))};
 const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3,careNeeds:{lightTextureNeed:8}},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const opts={inputs,confirmation,listingData:{products:[p]},formulaData:{[id]:f},evidenceData:{},alternateData:{[id]:b},strictApprovals:[],fingerprint:async()=>hash,resolveProduct:()=>p,catalogProduct:()=>undefined,now};
 const result=await proposeBasicCareApprovals({registry:{records:[]},formulas:{[id]:f},evidenceById:{},alternateEvidenceById:{[id]:b},occupiedCheck:()=>false,select:records=>selectReviewedBasicCare({...opts,records}),experienceCheck:async()=>true,now});
 expect(result.added).toHaveLength(1);
 const selected=await selectReviewedBasicCare({...opts,records:result.added});
 expect(selected[0]).toMatchObject({manufacturerFinish:"light",comparison:"description_matches_preference",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(selected[0].evidenceGrades.texture).toEqual(["B"]);
 for(const alternate of [{...b,observedIngredients:undefined},{...b,observedIngredients:[...f.ingredients,"향료"]},{...b,unresolvedVersionConflict:true},{...b,facts:{...b.facts,role:{...b.facts.role,quote:"changed provenance"}}}])expect(await selectReviewedBasicCare({...opts,records:result.added,alternateData:{[id]:alternate}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,confirmation:{...confirmation,knownAllergies:["example"]}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,catalogProduct:()=>p})).toEqual([]);
});

test("shared planner and runtime resolve only optional exact descriptions; no changes to approval or user safety",async()=>{
 const p={id,name:f.name,category:f.category,volume:f.volume,officialUrl:canonicalUrl,brand:"fixture"};
 const dated=(x,sourceUpdatedOn)=>({...x,sourceUpdatedOn,sourceDateVerified:true,sourceDateProofUrl:x.sourceUrl,sourceDateQuote:"synthetic documented revision"});
 const originalFacts=Object.fromEntries(Object.entries(row.facts).map(([k,x])=>[k,{...x,sourceUrl:canonicalUrl,sourceType:"official_domestic_product_page"}]));
 const originalTexture=dated({...fact("rich","fixture canonical texture"),sourceUrl:canonicalUrl,sourceType:"official_domestic_product_page"},"2026-12-01");
 const evidence={lookupId:id,formulaHash:hash,facts:{...originalFacts,texture:originalTexture}};
 const exact={...row,facts:{texture:dated(fact("light","fixture updated texture"),"2026-12-05")}};
 const resolve=alternate=>contract.resolveBasicCareFacts({id,formula:f,hash,evidence,alternate,now});
 const resolved=resolve(exact);
 expect(resolved.facts.texture).toEqual(originalTexture);
 expect(resolved.graded.conflicts).toContain("texture");
 expect(resolved.comparison).toMatchObject({status:"descriptive_preference_proposal",reason:"newer_verified_revision",descriptive:{texture:{value:"light"}}});
 const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3,careNeeds:{lightTextureNeed:8}},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const opts={inputs,confirmation,listingData:{products:[p]},formulaData:{[id]:f},evidenceData:{[id]:evidence},alternateData:{[id]:exact},strictApprovals:[],fingerprint:async()=>hash,resolveProduct:()=>p,catalogProduct:()=>undefined,now};
 const propose=(alternate,extra={})=>proposeBasicCareApprovals({registry:{records:[]},formulas:{[id]:f},evidenceById:{[id]:evidence},alternateEvidenceById:{[id]:alternate},occupiedCheck:()=>false,select:records=>selectReviewedBasicCare({...opts,alternateData:{[id]:alternate},records}),experienceCheck:async()=>true,now,...extra});
 const result=await propose(exact);
 expect(result.added).toHaveLength(1);
 expect(result.comparisonReviews).toEqual([{lookupId:id,formulaHash:hash,status:"descriptive_preference_proposal",reason:"newer_verified_revision",texture:"light"}]);
 expect(result.added[0]).not.toHaveProperty("comparisonReviews");
 expect(result.added[0]).toMatchObject({sourceClass:"official_domestic_product_page",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 const selected=await selectReviewedBasicCare({...opts,records:result.added});
 expect(selected[0]).toMatchObject({manufacturerFinish:"light",comparison:"description_matches_preference",texture:null,sensitivitySafe:false});
 const unknown={...exact,facts:{texture:fact("light","fixture without date")}};
 const tie={...exact,facts:{texture:dated(fact("light","fixture tied"),"2026-12-01")}};
 const lower={...exact,sourceType:"authorized_retailer_disclosure",facts:{texture:{...exact.facts.texture,sourceType:"authorized_retailer_disclosure"}}};
 const read=alternate=>selectReviewedBasicCare({...opts,records:result.added,alternateData:{[id]:alternate}});
 expect((await read(unknown))[0]).toMatchObject({manufacturerFinish:null,comparison:"not_comparable"});
 expect((await read(tie))[0]).toMatchObject({manufacturerFinish:null,comparison:"not_comparable"});
 expect(resolve(unknown).comparison.reason).toBe("unresolved_source_date_missing");
 expect(resolve(tie).comparison.reason).toBe("unresolved_equal_revision_date");
 expect((await read(lower))[0]).toMatchObject({manufacturerFinish:"rich",comparison:"description_differs"});
 const pendingRow={...exact,status:"description_reviewed"};
 expect((await read(pendingRow))[0]).toMatchObject({manufacturerFinish:null,comparison:"not_comparable"});
 expect((await propose(unknown)).added).toEqual(result.added);
 expect((await propose(lower)).added).toEqual(result.added);
 expect(await read({...exact,observedIngredients:[...f.ingredients,"향료"]})).toEqual([]);
 expect(await read({...exact,facts:{...exact.facts,useDirections:fact("different use","fixture conflict")}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,records:result.added,confirmation:{...confirmation,sensitive:true}})).toEqual([]);
 const refused=await propose(exact,{experienceCheck:async()=>false});
 expect(refused.added).toEqual([]);expect(refused.comparisonReviews).toEqual([]);
 const ordered=rankBasicCareOptions([{...selected[0],id:"z"},{...selected[0],id:"a"},{...(await read(lower))[0],id:"c"},{...(await read(tie))[0],id:"b"}],inputs.context);
 expect(ordered.map(x=>x.id)).toEqual(["a","z","b","c"]);
});

test("audit actual canonical and alternate rows together without writing data",()=>{
 const before=JSON.stringify({formulas,canonical,pending});
 const counts={formulas:0,canonicalRows:0,alternateRows:0,alternatePending:0,validatedAlternateRows:0,textureConflicts:0,resolved:0,unresolved:0,comparable:0,versionOrRequiredHolds:0};
 const asOf=Date.now();
 for(const [lookupId,formula] of Object.entries(formulas)){
  const evidence=canonical[lookupId],alternate=pending[lookupId];
  counts.formulas++;
  if(evidence)counts.canonicalRows++;
  if(alternate){
   counts.alternateRows++;
   if(alternate.status==="pending"||alternate.status==="source_review_pending")counts.alternatePending++;
   if(contract.validateAlternateRecord({id:lookupId,formula,hash:hashOf(formula),row:alternate,now:asOf})===null)counts.validatedAlternateRows++;
  }
  const r=contract.resolveBasicCareFacts({id:lookupId,formula,hash:hashOf(formula),evidence,alternate,now:asOf});
  if(r.graded.conflicts.includes("texture"))counts.textureConflicts++;
  if(r.comparison?.status==="descriptive_preference_proposal")counts.resolved++;
  if(r.comparison?.status==="unresolved_description_conflict")counts.unresolved++;
  if(r.comparison?.descriptive.texture)counts.comparable++;
  if(["canonical_identity_mismatch","declared_formula_conflict","existing_fact_conflict"].includes(r.reason))counts.versionOrRequiredHolds++;
 }
 expect(counts.formulas).toBe(Object.keys(formulas).length);
 expect(counts.resolved+counts.unresolved).toBeLessThanOrEqual(counts.textureConflicts);
 expect(JSON.stringify({formulas,canonical,pending})).toBe(before);
 console.log("SHARED_CONFLICT_INTEGRATION_AUDIT",JSON.stringify(counts));
});
