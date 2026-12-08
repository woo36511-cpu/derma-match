import {basicCareInciAlias,contextualIngredientReview,matchesBasicCareCaution,matchesBasicCareSupport} from "./basicCareIngredientContext";
import {createHash} from "crypto";
import registry from "../data/basicCareRecommendationApprovals.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import {getRoutineLookupProduct} from "./routineLookup";
import {getRecheckExperienceProducts} from "./recheckProductExperience";
import {getProductById} from "./productCatalog";
import {getProductEvidenceStatus} from "./productEvidence";
import {canOfferBasicCare,selectReviewedBasicCare,rankBasicCareOptions,basicCareFormulaBlocker,getBasicCareQualificationListings} from "./basicCareApprovedOptions";
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},
 routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const now=Date.parse("2026-12-06T12:00:00Z");
const baselineIds=new Set(["lookup:etude:42424","lookup:etude:42452","lookup:aestura:1117","lookup:bioderma:1474"]);
const baselineRecords=registry.records.filter(r=>baselineIds.has(r.lookupId));
const select=(extra={})=>selectReviewedBasicCare({inputs,confirmation,fingerprint,now,records:baselineRecords,...extra});
// Hypothetical non-duplicate catalog resolver only: do not count as live products.
const hypotheticalRecords=baselineRecords.map(r=>({...r,status:"reviewed_basic",scope:"general_adult_dry_basic_moisturizing_only"}));
const independent={records:hypotheticalRecords,resolveProduct:id=>({...formulas[id],id,officialUrl:formulas[id].sourceUrl}),catalogProduct:()=>undefined};
const simulate=(extra={})=>select({...independent,...extra});
test("actual catalog: both Etude lookup aliases resolve to existing reviewed products, no new approvals",async()=>{
 expect((await select()).map(x=>x.id)).toEqual(["lookup:aestura:1117","lookup:bioderma:1474"]);
 for(const r of registry.records.filter(x=>x.status==='existing_catalog_duplicate')){
  const resolved=getRoutineLookupProduct(r.lookupId),p=getProductById(r.existingCatalogId),f=formulas[r.lookupId];
  expect(resolved?.id).toBe(r.existingCatalogId);
  expect(p.name).toBe(f.name);expect(p.volume).toBe(f.volume);
  expect(p.fullIngredients).toEqual(f.ingredients);
  expect(p.evidence.sources.some(s=>s.url===f.sourceUrl)).toBe(true);
  expect(getProductEvidenceStatus(p).eligible).toBe(true);
 }
 // Even if someone relabels the duplicate record as reviewed, the resolver blocks it.
 expect((await select({records:hypotheticalRecords})).map(x=>x.id)).toEqual(['lookup:aestura:1117','lookup:bioderma:1474']);
});
test("hypothetical independent products can pass without invented ratings",async()=>{
 const rows=await simulate();
 expect(rows.map(x=>x.id).sort()).toEqual(baselineRecords.map(x=>x.lookupId).sort());
 for(const r of rows){expect(r.hydrationLevel).toBeNull();expect(r.texture).toBeNull();expect(r.tolerability).toBe("unconfirmed");expect(r.sensitivitySafe).toBe(false);}
});
test("unknown, adverse context, existing routine or allergy excludes the separate recommendation",async()=>{
 for(const c of [undefined,{}, {...confirmation,adult:false},{...confirmation,sensitive:true},{...confirmation,activeSkinProblem:true},{...confirmation,knownAllergies:["example"]}])expect(await simulate({confirmation:c})).toEqual([]);
 for(const i of [{...inputs,context:{...inputs.context,suppressedSlots:new Set(["cream"])}},{...inputs,context:{...inputs.context,currentFamilies:["retinoid"]}},{...inputs,safety:{blocked:true}},{...inputs,routineReview:{safetyBlocked:true}},{...inputs,context:{...inputs.context,isSensitive:true}},{...inputs,context:{...inputs.context,troubleScore:1}},{...inputs,retained:[{category:"cream"}]},{...inputs,slotReviews:{cream:{irritation:true}}}]){expect(canOfferBasicCare(i)).toBe(false);expect(await simulate({inputs:i})).toEqual([]);}
});
test("changed formula, existing held approval, hash failure, duplicate record and avoided product fail closed",async()=>{
 const id=baselineRecords[0].lookupId;
 const changed={...formulas,[id]:{...formulas[id],ingredients:[...formulas[id].ingredients,"향료"]}};
 expect((await simulate({formulaData:changed})).map(x=>x.id)).not.toContain(id);
 expect((await simulate({strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).map(x=>x.id)).not.toContain(id);
 expect(await simulate({fingerprint:async()=>null})).toEqual([]);
 expect((await simulate({records:[...hypotheticalRecords,hypotheticalRecords[0]]})).map(x=>x.id)).not.toContain(id);
 expect((await simulate({inputs:{...inputs,routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set([id])}}}})).map(x=>x.id)).not.toContain(id);
});

test("new independent Aestura product has a verified descriptive finish and no invented score",async()=>{const rows=await select();const x=rows.find(r=>r.id==="lookup:aestura:1117");expect(x?.manufacturerFinish).toBe("light");expect(x?.hydrationLevel).toBeNull();expect(x?.tolerability).toBe("unconfirmed");expect(getRoutineLookupProduct(x.id)?.id).toBe(x.id);expect(getProductById(x.id)).toBeUndefined();});
test("compare relevant verified attributes, never convert unknown to a score",()=>{const rows=[{id:"a",manufacturerFinish:null},{id:"b",manufacturerFinish:"rich"},{id:"c",manufacturerFinish:"light"}];expect(rankBasicCareOptions(rows,{careNeeds:{lightTextureNeed:8}}).map(r=>r.id)).toEqual(["c","a","b"]);expect(rankBasicCareOptions(rows,{careNeeds:{lightTextureNeed:2}}).map(r=>r.id)).toEqual(["a","b","c"]);expect(rankBasicCareOptions(rows,{careNeeds:{lightTextureNeed:8}})[1].comparison).toBe("not_comparable");});

test("real Aestura recommendation keeps exact SKU and formula in existing-product experience collection",async()=>{
 const rows=await select();const p=rows.find(r=>r.id==="lookup:aestura:1117");expect(p).toBeTruthy();
 const clock=jest.spyOn(Date,"now").mockReturnValue(now);
 try{const collected=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});
  expect(collected).toHaveLength(1);expect(collected[0].id).toBe(p.id);expect(collected[0].volume).toBe("150ml");
  expect(await fingerprint(collected[0].catalogFormula)).toBe(p.formulaHash);
  expect(getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"never_used"}})).toEqual([]);
 }finally{clock.mockRestore();}
});


test("Bioderma 1474 basic moisturizing proposal: exact current identity, no fabricated fit and original option retained",async()=>{
 const id="lookup:bioderma:1474",r=registry.records.find(x=>x.lookupId===id),f=formulas[id];
 const rows=await select(),p=rows.find(x=>x.id===id);
 expect(rows.map(x=>x.id)).toContain("lookup:aestura:1117");
 expect(p).toBeTruthy();expect(p.name).toBe(f.name);expect(p.volume).toBe("200ml");expect(p.formulaHash).toBe(await fingerprint(f));
 expect(p.formulaHash).toBe(r.formulaHash);expect(p.manufacturerFinish).toBeNull();expect(p.hydrationLevel).toBeNull();expect(p.tolerability).toBe("unconfirmed");expect(p.sensitivitySafe).toBe(false);
 expect(getRoutineLookupProduct(id)?.id).toBe(id);expect(getProductById(id)).toBeUndefined();
 const light=await select({inputs:{...inputs,context:{...inputs.context,careNeeds:{lightTextureNeed:8}}}});
 expect(light[0].id).toBe("lookup:aestura:1117");expect(light.find(x=>x.id===id)?.comparison).toBe("not_comparable");
 expect((await select({strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).map(x=>x.id)).not.toContain(id);
 expect((await select({inputs:{...inputs,context:{...inputs.context,isSensitive:true}}}))).toEqual([]);
 const clock=jest.spyOn(Date,"now").mockReturnValue(now);
 try{const collected=getRecheckExperienceProducts([{id,reaction:"comfortable"}],[],{[id]:{status:"consistent"}});
  expect(collected).toHaveLength(1);expect(collected[0].id).toBe(id);expect(collected[0].volume).toBe("200ml");expect(await fingerprint(collected[0].catalogFormula)).toBe(r.formulaHash);
  expect(getRecheckExperienceProducts([{id}],[],{[id]:{status:"never_used"}})).toEqual([]);
 }finally{clock.mockRestore();}
});

test("related held pack size blocks an otherwise eligible independent basic product",async()=>{
 const id="lookup:aestura:1117",f=formulas[id];
 const prior={lookupId:"lookup:aestura:historical-pack-fixture",name:f.name,brand:"에스트라",category:"cream",volume:"300ml",fullIngredients:[...f.ingredients],catalogAudit:{status:"recheck_hold"}};
 expect((await select()).map(x=>x.id)).toContain(id);
 expect((await select({strictApprovals:[prior]})).map(x=>x.id)).not.toContain(id);
});

test("cream queue uses identical formula-only gates, without converting a missing caution to safety",()=>{
 const f={ingredients:["정제수","글리세린","스쿠알란"],hydrationSignal:true};
 expect(basicCareFormulaBlocker(f,"cream")).toBeNull();
 expect(basicCareFormulaBlocker({...f,ingredients:[...f.ingredients,"향료"]},"cream")).toBe("ingredient_caution");
 expect(basicCareFormulaBlocker({...f,ingredients:[...f.ingredients,"페녹시에탄올"]},"cream")).toBeNull();
 expect(basicCareFormulaBlocker({...f,ingredients:[...f.ingredients,"에탄올"]},"cream")).toBe("ingredient_caution");
 expect(basicCareFormulaBlocker({...f,hydrationSignal:false},"cream")).toBe("hydration_formula_support_missing");
 expect(basicCareFormulaBlocker({...f,ingredients:["정제수","스쿠알란"]},"cream")).toBe("humectant_support_missing");
 expect(basicCareFormulaBlocker({...f,ingredients:["정제수","글리세린"]},"cream")).toBe("emollient_support_missing");
 expect(basicCareFormulaBlocker({...f,ingredients:["정제수",""]},"cream")).toBe("formula_ingredients_invalid");
 for(const id of ["lookup:aestura:1117","lookup:bioderma:1474"])expect(basicCareFormulaBlocker(formulas[id],"cream")).toBeNull();
});

test("INCI support uses exact aliases, not fuzzy name matching; original formula stays unchanged",async()=>{
 const ids=["lookup:avene:3282770138801","lookup:avene:3282770144130","lookup:avene:3282770146394"];
 const snapshots=ids.map(id=>JSON.stringify(formulas[id]));
 const hashes=await Promise.all(ids.map(id=>fingerprint(formulas[id])));
 expect(basicCareFormulaBlocker(formulas[ids[0]],"cream")).toBeNull();
 for(const id of ids.slice(1))expect(basicCareFormulaBlocker(formulas[id],"cream")).toBe("ingredient_caution");
 expect(ids.map(id=>JSON.stringify(formulas[id]))).toEqual(snapshots);
 expect(await Promise.all(ids.map(id=>fingerprint(formulas[id])))).toEqual(hashes);
 expect(basicCareInciAlias("GLYCERIN")).toBe("글리세린");
 expect(basicCareInciAlias("CETEARYL ALCOHOL")).toBe("세테아릴알코올");
 expect(basicCareInciAlias("SQUALENE")).toBeNull();
 expect(basicCareInciAlias("GLYCERIN/OTHER INGREDIENT")).toBeNull();
 expect(matchesBasicCareSupport("SODIUM COCOYL ISETHIONATE",/코코일/u)).toBe(true);
 expect(matchesBasicCareSupport("GLYCERIN/OTHER",/^글리세린$/u)).toBe(false);
 for(const x of ["ALCOHOL","ETHANOL","ALCOHOL DENAT.","GLYCOLIC ACID","TRANEXAMIC ACID","LAVANDULA ANGUSTIFOLIA OIL"])
  expect(matchesBasicCareCaution(x,/에탄올|변성알코올|글라이콜릭애씨드|트라넥사믹애씨드|라벤더오일/iu)).toBe(true);
 expect(matchesBasicCareCaution("CETEARYL ALCOHOL",/에탄올|변성알코올/iu)).toBe(false);
 expect(matchesBasicCareCaution("PHENOXYETHANOL",/ethanol|에탄올/iu)).toBe(false);
 expect(registry.records.some(x=>ids.includes(x.lookupId)&&x.status==="reviewed_basic")).toBe(false);
});

test("functional actives missing from old regex are routed to individual review in every slot",()=>{
 for(const id of ["lookup:numbuzin:178","lookup:numbuzin:179","lookup:numbuzin:183","lookup:skin1004:419"]){
  const f=formulas[id];
  const slot=f.category==="moisturizer"?"cream":f.category;
  expect(basicCareFormulaBlocker(f,slot)).toBe("ingredient_caution");
  expect(registry.records.some(r=>r.lookupId===id&&r.status==="reviewed_basic")).toBe(false);
 }
 for(const label of ["코직애씨드","KOJIC ACID","바쿠치올","BAKUCHIOL","바쿠치올 (100 ppm)"]){
  expect(matchesBasicCareCaution(label,/never-match/u)).toBe(true);
 }
 expect(matchesBasicCareCaution("KOJIC DIPALMITATE",/never-match/u)).toBe(false);
});


test("contextual queue recognizes exact INCI caution aliases like the runtime without rewriting labels",()=>{
 const labels=["GLYCOLIC ACID (100 ppm)","ALCOHOL DENAT.","LAVANDULA ANGUSTIFOLIA OIL","GLYCERIN/OTHER","BAKUCHIOL"];
 const snapshot=[...labels];
 const rows=contextualIngredientReview(labels,/글라이콜릭애씨드|변성알코올|라벤더오일/u,"leave_on");
 expect(rows.map(x=>[x.label,x.family])).toEqual([
  [labels[0],"exfoliation_or_ph_review"],[labels[1],"alcohol"],[labels[2],"fragrance_or_sensitization_signal"],[labels[4],"functional_active_review"]
 ]);
 expect(rows[0].quantity).toEqual({value:100,unit:"ppm"});
 expect(rows.every(x=>x.approvalEffect==="none"&&x.exposure==="leave_on")).toBe(true);
 expect(labels).toEqual(snapshot);
});


test("verified listed SKU is reachable in the default basic-care listing view; real fragrance hold remains",async()=>{
 const id="listed:e4c0a4e19a73dab326b5986c",actual=formulas[id];
 // A historical fixture can disappear after a verified catalog revision.
 if(!actual)return;
 const p=getBasicCareQualificationListings().products.find(x=>x.id===id);
 expect(p).toBeDefined();
 expect(p).toMatchObject({id,name:actual.name,volume:actual.volume,category:actual.category,officialUrl:actual.sourceUrl});
 const resolved=getRoutineLookupProduct(id);
 expect(resolved).toMatchObject({id,name:actual.name,volume:actual.volume,category:actual.category,officialUrl:actual.sourceUrl});
 expect(basicCareFormulaBlocker(actual,"cream")).toBe("ingredient_caution");
 // Hypothetical inputs only: prove the listing gate no longer rejects an
 // otherwise eligible listed identity. Never write synthetic data or approval.
 const date=Date.parse("2026-12-08T12:00:00Z"),checkedAt="2026-12-08";
 const synthetic={...actual,checkedAt,ingredients:["정제수","글리세린","스쿠알란"],hydrationSignal:true};
 const hash=await fingerprint(synthetic),fact=value=>({value,quote:"synthetic fixture only",sourceUrl:actual.sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt});
 const evidenceData={[id]:{lookupId:id,formulaHash:hash,facts:{facialUse:fact("face"),role:fact("hydration"),useDirections:fact("얼굴에 펴 바름")}}};
 const record={lookupId:id,name:actual.name,volume:actual.volume,sourceUrl:actual.sourceUrl,formulaHash:hash,checkedAt,sourceClass:"official_domestic_product_page",manufacturerPurpose:"synthetic fixture only",status:"reviewed_basic",scope:"general_adult_dry_basic_moisturizing_only",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false};
 const args={inputs,confirmation,records:[record],fingerprint,now:date,formulaData:{[id]:synthetic},evidenceData,alternateData:{}};
 expect((await selectReviewedBasicCare(args)).map(x=>x.id)).toEqual([id]);
 expect(await selectReviewedBasicCare({...args,confirmation:{...confirmation,sensitive:true}})).toEqual([]);
 expect(await selectReviewedBasicCare({...args,formulaData:{[id]:actual}})).toEqual([]);
 expect(await selectReviewedBasicCare({...args,strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).toEqual([]);
 expect(await selectReviewedBasicCare({...args,listingData:{products:[]}})).toEqual([]);
});
