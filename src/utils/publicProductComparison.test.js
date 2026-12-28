import tier from "./fieldEvidenceTiers";
import comparison from "./publicProductComparison";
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
