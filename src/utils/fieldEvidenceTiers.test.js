import {createHash} from "crypto";
import tier from "./fieldEvidenceTiers";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidence from "../data/catalogQualificationEvidence.json";
import strict from "../data/catalogRecommendationApprovals.json";
import basic from "../data/basicCareRecommendationApprovals.json";
const {assessEvidence,summarizeFields,compareDescriptivePreference,auditCanonicalFields}=tier;
const hashOf=f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const now=Date.parse("2026-12-06T15:00:00+09:00"),checkedAt="2026-12-06",id="lookup:fixture:1";
const formula={name:"Fixture cream",volume:"50ml",category:"moisturizer",sourceUrl:"https://example.com/official",checkedAt,ingredients:["정제수","글리세린"],hydrationSignal:true};
const hash=hashOf(formula);
const identity={lookupId:id,name:formula.name,volume:formula.volume,category:formula.category,market:"KR",reviewed:true,unresolvedConflict:false,basis:"matched_gtin",proofUrl:"https://example.com/proof",proof:"Fixture only"};
const base={lookupId:id,formulaHash:hash,checkedAt,verification:"reviewed",quote:"Fixture description",field:"texture",value:"light",sourceUrl:"https://example.com/retail",sourceType:"retailer_product_description",directAccessVerified:true,identity};
const assess=claim=>assessEvidence({id,formula,hash,claim,now});
const exact={...identity,formulaHash:hash,observedIngredients:formula.ingredients,formulaProofUrl:"https://example.com/label"};
test("retailer SKU-only information is distinct from a matching declaration and from a verified trial",()=>{
 expect(assess(base)).toMatchObject({accepted:true,tier:"B",link:"product_only",use:"limited_product_description"});
 expect(assess({...base,identity:exact})).toMatchObject({accepted:true,tier:"B",link:"declared_formula_match"});
 for(const change of [{identity:{...identity,volume:"100ml"}},{identity:{...identity,unresolvedConflict:true}},{identity:{...identity,market:"US"}},{directAccessVerified:false},{verification:"pending"},{checkedAt:"2025-01-01"},{formulaHash:"old"},{field:"irritationMeasurement"},{field:"sunProtection"}])expect(assess({...base,...change}).accepted).toBe(false);
 expect(assess({...base,identity:{...exact,observedIngredients:["글리세린","정제수"]}})).toMatchObject({accepted:false,reason:"declared_formula_conflict"});
 const s={...base,sourceType:"same_finished_product_study",identity:exact,field:"hydrationMeasurement",value:{measurement:10,unit:"instrument units"},study:{versionVerified:true,versionProofUrl:"https://example.com/version",versionProof:"Fixture batch mapping",institution:"Fixture lab",sampleSize:20,population:"adults",duration:"2 weeks",conditions:"controlled",endpoint:"hydration",method:"instrument",limitations:"fixture"}};
 expect(assess(s)).toMatchObject({tier:"S",use:"endpoint_specific_measurement"});
 expect(assess({...s,study:{...s.study,versionVerified:false}}).accepted).toBe(false);
 expect(assess({...s,identity}).accepted).toBe(false);
});
test("official statements, ingredient inference and reviews do not become safety or efficacy claims",()=>{
 const a=assess({...base,sourceType:"official_domestic_product_page",sourceUrl:formula.sourceUrl});
 const c=assess({...base,sourceType:"internal_verified_formula_analysis",sourceUrl:formula.sourceUrl,field:"hydrationRoleSignal",value:true});
 const d=assess({...base,sourceType:"public_review_observation",field:"finish",value:"light"});
 expect(a).toMatchObject({tier:"A",use:"descriptive_fact"});
 expect(c).toMatchObject({tier:"C",use:"inference_only"});
 expect(d).toMatchObject({tier:"D",use:"observation_only"});
 for(const x of [a,c,d])expect(x).not.toHaveProperty("sensitivitySafe");
 expect(assess({...base,sourceType:"consented_aggregate",count:20}).accepted).toBe(false);
 expect(summarizeFields([a,c,d]).descriptive).toEqual({texture:a});
});
test("comparison only in existing eligible pool; conflicts and unknown remain non-comparable",()=>{
 const a=assess({...base,sourceType:"official_domestic_product_page",sourceUrl:formula.sourceUrl});
 const b=assess({...base,identity:exact});
 const rich=assess({...base,identity:exact,value:"rich"});
 const rows=[{id:"new",eligible:true,evidence:summarizeFields([b])},{id:"old",eligible:true,evidence:summarizeFields([rich])},{id:"unknown",eligible:true,evidence:summarizeFields([assess(base)])},{id:"held",eligible:false,evidence:summarizeFields([a])},{id:"conflict",eligible:true,evidence:summarizeFields([a,rich])}];
 expect(compareDescriptivePreference(rows,"texture","light").map(x=>x.comparison)).toEqual(["description_matches_preference","description_differs","not_comparable","not_comparable","not_comparable"]);
 expect(compareDescriptivePreference(rows,"texture","rich").slice(0,2).map(x=>x.comparison)).toEqual(["description_differs","description_matches_preference"]);
 expect(compareDescriptivePreference(rows,"texture",null).every(x=>x.comparison==="not_requested")).toBe(true);
 expect(rows[3].eligible).toBe(false);
 expect(summarizeFields([a,rich]).conflicts).toEqual(["texture"]);
 expect(compareDescriptivePreference([{id:"tie1",eligible:true,evidence:summarizeFields([a])},{id:"tie2",eligible:true,evidence:summarizeFields([b])}],"texture","light").map(x=>x.id)).toEqual(["tie1","tie2"]);
});
test("actual catalog shadow audit: all verified IDs, no mutation and no generated approval",()=>{
 const before=JSON.stringify({formulas,evidence,strict,basic});
 const counts={};
 for(const [lookupId,f] of Object.entries(formulas)){
  const r=auditCanonicalFields({id:lookupId,formula:f,hash:hashOf(f),evidence:evidence[lookupId],now});
  const c=counts[f.category]??={total:0,identityConflict:0,completeBasicDescriptions:0,A:0,C:0,missingFace:0,missingDirections:0,missingRole:0,missingTexture:0};
  c.total++;
  if(r.identityConflict)c.identityConflict++;
  for(const list of Object.values(r.fields))for(const x of list){if(x.tier==="A"||x.tier==="C")c[x.tier]++;expect(x.tier).not.toBe("S");}
  const d=r.descriptive;
  if(!d.facialUse)c.missingFace++;if(!d.useDirections)c.missingDirections++;if(!d.role)c.missingRole++;if(!d.texture)c.missingTexture++;
  if(d.facialUse&&d.useDirections&&d.role)c.completeBasicDescriptions++;
  expect(r).not.toHaveProperty("approval");
 }
 expect(Object.values(counts).reduce((n,x)=>n+x.total,0)).toBe(Object.keys(formulas).length);
 expect(JSON.stringify({formulas,evidence,strict,basic})).toBe(before);
 console.log("FIELD_EVIDENCE_SHADOW_AUDIT",JSON.stringify(counts));
});

test("C role matches are recomputed from the exact declared ingredient names; never supplied scores",()=>{
 const {matchIngredientSignals}=require("./qualificationIngredientSignals");
 const enriched={...formula,ingredients:["정제수","글리세린","판테놀(100ppm)","세라마이드엔피","나이아신아마이드","향료","카올린","스쿠알란"]};
 const h=hashOf(enriched),signals=matchIngredientSignals(enriched.ingredients),audit=auditCanonicalFields({id,formula:enriched,hash:h,now});
 expect(signals.humectants).toEqual(["글리세린","판테놀(100ppm)"]);
 for(const field of ["humectantIngredients","emollientIngredients","barrierRelatedIngredients","soothingRelatedIngredients","toneRelatedIngredients","cleansingAbsorbentIngredients","cautionSignalIngredients"]){
  expect(audit.fields[field][0]).toMatchObject({tier:"C",use:"inference_only",formulaHash:h});
  expect(audit.descriptive[field]).toBeUndefined();
 }
 const forged={...base,formulaHash:h,sourceType:"internal_verified_formula_analysis",sourceUrl:enriched.sourceUrl,field:"humectantIngredients",value:["fake"]};
 expect(assessEvidence({id,formula:enriched,hash:h,claim:forged,now}).accepted).toBe(false);
 expect(assessEvidence({id,formula:enriched,hash:h,claim:{...forged,value:signals.humectants},now}).tier).toBe("C");
 const d=assess({...base,sourceType:"public_review_observation",field:"finish",value:"light",directAccessVerified:false});
 expect(d.accepted).toBe(false);
 expect(audit).not.toHaveProperty("approval");
});
test("supplementary B/C/D evidence stays outside ranking and omits conflicting descriptive claims",()=>{
 const limited=assess(base),d=assess({...base,sourceType:"public_review_observation",field:"finish",value:"light"});
 const c=auditCanonicalFields({id,formula,hash,now}).fields.humectantIngredients[0];
 const graded=summarizeFields([limited,d,c]);
 expect(tier.summarizeSupplementaryEvidence(graded).map(x=>x.tier).sort()).toEqual(["B","C","D"]);
 expect(compareDescriptivePreference([{eligible:true,evidence:graded}],"texture","light")[0].comparison).toBe("not_comparable");
 const rich=assess({...base,identity:exact,value:"rich"});
 expect(tier.summarizeSupplementaryEvidence(summarizeFields([limited,rich,d,c])).some(x=>x.field==="texture")).toBe(false);
});
