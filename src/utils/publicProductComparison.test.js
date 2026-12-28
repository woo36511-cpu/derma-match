/* global globalThis */
import tier from "./fieldEvidenceTiers";
import comparison from "./publicProductComparison";
import {createHash} from "crypto";
import {mergeEvidence} from "../../scripts/qualification/mergeEvidence.mjs";
import batch from "../../scripts/qualification/evidence-batches/avene-control-cream-texture-20261228.json";
import actualFormulas from "../data/verifiedRoutineFormulas.json";
import actualEvidence from "../data/catalogQualificationEvidence.json";
import registry from "../data/basicCareRecommendationApprovals.json";
import listings from "./qualificationListings";
import baseListings from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import listedSources from "../data/listedFormulaSources.json";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
const {assessEvidence,summarizeFields}=tier;
const {readPublicComparison,comparePublicTarget}=comparison;
const id="lookup:fixture:public",hash="fixture-hash",now=Date.parse("2026-12-28T12:00:00Z");
const formula={name:"fixture",volume:"50ml",category:"cream",sourceUrl:"https://example.com/official",ingredients:["정제수","글리세린"]};
const identity={lookupId:id,name:formula.name,volume:formula.volume,category:formula.category,market:"KR",reviewed:true,unresolvedConflict:false,basis:"matched_gtin",proofUrl:"https://example.com/id",proof:"fixture",formulaHash:hash,observedIngredients:formula.ingredients,formulaProofUrl:"https://example.com/label"};
const base={lookupId:id,formulaHash:hash,field:"texture",value:"light",sourceType:"retailer_product_description",sourceUrl:"https://example.com/detail",quote:"fixture",checkedAt:"2026-12-28",verification:"reviewed",directAccessVerified:true,identity};
const assess=(over={})=>assessEvidence({id,formula,hash,now,claim:{...base,...over}});
const read=(claims,pattern="dry",slot="cream")=>readPublicComparison(summarizeFields(claims),{skinPattern:pattern},slot);
test("exact reviewed retailer description reaches comparison; SKU-only, conflict and stale do not",()=>{
 expect(read([assess()]).texture).toMatchObject({tier:"B",value:"light"});
 expect(read([assess({identity:{...identity,observedIngredients:undefined}})]).texture).toBeNull();
 expect(read([assess(),assess({value:"rich"})]).texture).toBeNull();
 expect(read([assess({checkedAt:"2025-01-01"})]).texture).toBeNull();
 expect(read([assess()],"dry","cleanser").texture).toBeNull();
});
test("reviewed target only resolves explicit compatible pattern and never creates a numeric score",()=>{
 const dry=read([assess({field:"skinTarget",value:"dry"})]);
 const oily=read([assess({field:"skinTarget",value:"oily"})]);
 const unknown=read([]);
 expect(dry.targetMatch).toBe("matches");expect(oily.targetMatch).toBe("differs");
 expect(comparePublicTarget({publicEvidence:dry},{publicEvidence:unknown})).toBeLessThan(0);
 expect(comparePublicTarget({publicEvidence:unknown},{publicEvidence:oily})).toBeLessThan(0);
 expect(read([assess({field:"skinTarget",value:"oily"})],"oily_with_dryness").targetMatch).toBe("unconfirmed");
 expect(dry).not.toHaveProperty("score");
});
test("trial data retains exact endpoint and study limits; review remains observation only",()=>{
 const study={versionVerified:true,versionProofUrl:"https://example.com/version",versionProof:"fixture",institution:"lab",sampleSize:22,population:"adults",duration:"2 weeks",conditions:"controlled",endpoint:"hydration",method:"instrument",limitations:"fixture"};
 const claim=assess({field:"hydrationMeasurement",sourceType:"same_finished_product_study",value:{measurement:10,unit:"units"},study});
 const review=assess({field:"finish",sourceType:"public_review_observation",value:"light"});
 const result=read([claim,review]);
 expect(result.studies[0]).toMatchObject({value:{measurement:10,unit:"units"},study:{sampleSize:22,limitations:"fixture"}});
 expect(result.observations[0]).not.toHaveProperty("quote");
 expect(result.texture).toBeNull();expect(result.targetMatch).toBe("unconfirmed");
 expect(read([assess({field:"hydrationMeasurement",sourceType:"same_finished_product_study",value:{measurement:10,unit:"units"},study:{...study,versionVerified:false}})]).studies).toEqual([]);
});

// Real active formula and approved record. The independent batch is not an
// approval or published evidence; replay a pure merge and compare live selectors.

test("real approved Avene formula: reviewed optional texture changes preference comparison without changing approved membership",async()=>{
 const id="lookup:avene:3282770138801";
 const at=Date.parse("2026-12-28T11:51:00Z");
 const fp=f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
 const before=JSON.stringify({registry,actualFormulas,actualEvidence});
 const original=actualEvidence[id];
 expect(original.facts.texture).toEqual(batch[id].facts.texture);
 const historicalEvidence={...actualEvidence,[id]:{...original,facts:{...original.facts}}};
 delete historicalEvidence[id].facts.texture;
 expect(fp(actualFormulas[id])).toBe(batch[id].formulaHash);
 // CRA's jsdom test realm lacks structuredClone. These inputs are JSON
 // ledgers; use a scoped JSON clone only in that realm, leaving the Node
 // production merge implementation and its native tests untouched.
 const originalClone=globalThis.structuredClone;
 let merged;
 try{
  if(typeof originalClone!=="function")globalThis.structuredClone=value=>JSON.parse(JSON.stringify(value));
  merged=mergeEvidence({main:historicalEvidence,batches:[batch],formulas:actualFormulas,listings:listings(baseListings,expansion,retail,listedSources),fingerprint:fp});
 }finally{
  if(typeof originalClone!=="function")delete globalThis.structuredClone;
 }
 expect(merged.approvalEffect).toBe("none");
 expect(merged.added).toEqual([]);
 expect(merged.updated).toEqual([id]);
 expect(merged.addedFacts).toEqual([{id,field:"texture"}]);
 expect(merged.evidence).toEqual(actualEvidence);
 expect(merged.evidence[id].observations).toEqual(original.observations);
 const records=registry.records;
 const safety={blocked:false},routineReview={safetyBlocked:false,personalProductFeedback:{avoided:new Set()}};
 const summary=[];
 for(const [level,mainConcern] of [[3,"dehydration"],[5,"none"],[8,"oiliness"]]){
  const inputs={safety,context:{level,mainConcern,isSensitive:false,troubleScore:0,careNeeds:{lightTextureNeed:8}},routineReview,retained:[],slotReviews:{}};
  const confirmation={adult:true,dry:level===3,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
  const select=evidenceData=>selectReviewedBasicCare({inputs,confirmation,records,evidenceData,fingerprint:async f=>fp(f),now:at});
  const a=(await select(historicalEvidence)).filter(x=>x.slot==="cream");
  const b=(await select(actualEvidence)).filter(x=>x.slot==="cream");
  expect(a.map(x=>[x.id,x.formulaHash]).sort()).toEqual(b.map(x=>[x.id,x.formulaHash]).sort());
  const p=b.find(x=>x.id===id),old=a.find(x=>x.id===id);
  expect(old).toBeTruthy();
  expect(p).toMatchObject({manufacturerFinish:"light",comparison:"description_matches_preference",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  expect(p.formulaHash).toBe(old.formulaHash);
  expect(b.findIndex(x=>x.id===id)).toBeLessThanOrEqual(a.findIndex(x=>x.id===id));
  summary.push({level,eligibleCreams:b.length,before:a.findIndex(x=>x.id===id)+1,after:b.findIndex(x=>x.id===id)+1,oldComparison:old.comparison,newComparison:p.comparison});
 }
 expect(JSON.stringify({registry,actualFormulas,actualEvidence})).toBe(before);
 console.log("PUBLIC_EVIDENCE_REAL_RUNTIME "+JSON.stringify({id,summary,approvalEffect:"none",productionEffect:"none"}));
});

test("confidence is field-specific; missing or conflicting descriptions are not measured fit",()=>{
 const fit={evidenceType:"ingredient_inference",skinPattern:"dry"};
 const empty=readPublicComparison(summarizeFields([]),fit,"cream");
 expect(empty.confidence).toEqual({formulaFit:"ingredient_inference",texture:"unconfirmed",skinTarget:"unconfirmed",finishedProductEndpoints:[],externalObservationFields:[],measuredPersonalFit:false});
 const withTexture=readPublicComparison(summarizeFields([assess()]),fit,"cream");
 expect(withTexture.confidence).toEqual({...empty.confidence,texture:"reviewed_description"});
 expect(readPublicComparison(summarizeFields([assess(),assess({value:"rich"})]),fit,"cream").confidence).toEqual(empty.confidence);
 expect(comparePublicTarget({publicEvidence:empty},{publicEvidence:withTexture})).toBe(0);
});
