import { getCatalogExperienceReference,getApprovedExperienceFit } from "./approvedExperienceFit";
import { products } from "../data/products";
import { getProductEvidenceStatus } from "./productEvidence";
import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";

const now=Date.parse("2026-12-04T12:00:00Z");
const id="lookup:fixture:1";
const f={name:"fixture",category:"moisturizer",volume:"40ml",sourceUrl:"https://example.com",ingredients:["정제수","글리세린"],checkedAt:"2026-12-04"};
const p={id:99,name:f.name,category:"cream",volume:f.volume,link:f.sourceUrl,fullIngredients:f.ingredients,legacyLookupIds:[id],evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}};
test("canonical alias must exactly match formula and is never guessed from name",()=>{
  expect(getCatalogExperienceReference(p,{[id]:f},now)).toEqual({id,formula:f});
  expect(getCatalogExperienceReference(p,{[id]:{...f,checkedAt:new Date(now+3600000).toISOString()}},now)).toBeNull();
  for(const patch of [{volume:"50ml"},{link:"https://other.example"},{fullIngredients:["정제수"]},{legacyLookupIds:[]}])expect(getCatalogExperienceReference({...p,...patch},{[id]:f},now)).toBeNull();
  expect(getCatalogExperienceReference({...p,legacyLookupIds:[id,"lookup:fixture:2"]},{[id]:f,"lookup:fixture:2":f},now)).toBeNull();
});
test("approved fit uses only eligible exact linked product and fresh matching aggregate",()=>{
  // The replay refreshes actual catalog timestamps. Evaluate live data at execution time,
  // not the fixed clock for the synthetic identity fixture above.
  const now=Date.now();
  const product=products.find(p=>getProductEvidenceStatus(p).eligible && getCatalogExperienceReference(p,formulas,now));
  expect(product).toBeDefined();
  const {id,formula}=getCatalogExperienceReference(product,formulas,now);
  const formulaHash=createHash("sha256").update(JSON.stringify([formula.name,formula.category,formula.volume,formula.sourceUrl,formula.ingredients])).digest("hex");
  const candidate={id,category:formula.category,volume:formula.volume,formulaHash,formulaCheckedAt:formula.checkedAt};
  const row={product_id:id,volume:formula.volume,category:formula.category,catalog_formula_hash:formulaHash,catalog_formula_checked_at:formula.checkedAt,measurement_version:"adaptive-skin-axes-v3",skin_band:"dry",moisture_covered:true,light_covered:true,rinse_covered:true,moisture_signal:1,light_signal:1,rinse_signal:1,refreshed_at:new Date(now).toISOString()};
  const ctx={isSensitive:false,experienceSkinProfile:{skinState:{dryness:8,oiliness:2},measurementVersion:"adaptive-skin-axes-v3"},approvedExperience:new Map([[product.id,{candidate,rows:[row]}]])};
  expect(getApprovedExperienceFit(product,{eligible:true},3,ctx,now)).toBeCloseTo(0.25);
  expect(getApprovedExperienceFit(product,{eligible:false},3,ctx,now)).toBe(0);
  expect(getApprovedExperienceFit(product,{eligible:true},3,{...ctx,isSensitive:true},now)).toBe(0);
  expect(getApprovedExperienceFit(product,{eligible:true},3,{...ctx,reactionProductId:product.id},now)).toBe(0);
  expect(getApprovedExperienceFit(product,{eligible:true},3,ctx,now+3*3600000)).toBe(0);
});

test("listed reference is eligible only with an exact reviewed formula; existing alias wins if identical",()=>{
  const listed="listed:4a1746fcbf0c2a0dbbe98e18";
  const product={...p,id:listed,legacyLookupIds:[]};
  expect(getCatalogExperienceReference(product,{[listed]:f},now)).toEqual({id:listed,formula:f});
  expect(getCatalogExperienceReference({...product,legacyLookupIds:[id]},{[id]:f,[listed]:f},now)).toEqual({id,formula:f});
  expect(getCatalogExperienceReference({...product,legacyLookupIds:[id]},{[id]:f,[listed]:{...f,checkedAt:"2026-12-03"}},now)).toBeNull();
  expect(getCatalogExperienceReference({...product,evidence:{}},{[listed]:f},now)).toBeNull();
});
