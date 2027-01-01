import {createHash} from "crypto";
import registry from "../data/basicCareRecommendationApprovals.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import archive from "../data/formulaRecheckArchive.json";
import {getRoutineLookupProduct} from "./routineLookup";
import {readOfficialFormula} from "../services/officialCosmetics";
import {getRecheckExperienceProducts} from "./recheckProductExperience";
import {getProductById} from "./productCatalog";
import {getProductEvidenceStatus} from "./productEvidence";
import {canOfferBasicCare,selectReviewedBasicCare,rankBasicCareOptions} from "./basicCareApprovedOptions";
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},
 routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const now=Date.parse("2026-12-06T12:00:00Z");
const baselineIds=new Set(["lookup:etude:42424","lookup:etude:42452","lookup:aestura:1117","lookup:bioderma:1474"]);
const baselineRecords=registry.records.filter(r=>baselineIds.has(r.lookupId));
const biodermaId="lookup:bioderma:1474";
const historicalBioderma=formulas[biodermaId]??archive.products[biodermaId]?.versions[archive.products[biodermaId]?.latestRecheck?.previousEvidenceHash]?.previousVerified;
const fixtureFormulas={...formulas,[biodermaId]:historicalBioderma};
const expectedLiveBaseline=["lookup:aestura:1117",...(formulas[biodermaId]?[biodermaId]:[])];
const select=(extra={})=>selectReviewedBasicCare({inputs,confirmation,fingerprint,now,records:baselineRecords,...extra});
// Hypothetical non-duplicate catalog resolver only: do not count as live products.
const hypotheticalRecords=baselineRecords.map(r=>({...r,status:"reviewed_basic",scope:"general_adult_dry_basic_moisturizing_only"}));
const independent={records:hypotheticalRecords,formulaData:fixtureFormulas,resolveProduct:id=>({...fixtureFormulas[id],id,officialUrl:fixtureFormulas[id].sourceUrl}),catalogProduct:()=>undefined};
const simulate=(extra={})=>select({...independent,...extra});
test("actual catalog: both Etude lookup aliases resolve to existing reviewed products, no new approvals",async()=>{
 expect((await select()).map(x=>x.id)).toEqual(expectedLiveBaseline);
 for(const r of registry.records.filter(x=>x.status==='existing_catalog_duplicate')){
  const resolved=getRoutineLookupProduct(r.lookupId),p=getProductById(r.existingCatalogId),f=formulas[r.lookupId];
  expect(resolved?.id).toBe(r.existingCatalogId);
  expect(p.name).toBe(f.name);expect(p.volume).toBe(f.volume);
  expect(p.fullIngredients).toEqual(f.ingredients);
  expect(p.evidence.sources.some(s=>s.url===f.sourceUrl)).toBe(true);
  expect(getProductEvidenceStatus(p).eligible).toBe(true);
 }
 // Even if someone relabels the duplicate record as reviewed, the resolver blocks it.
 expect((await select({records:hypotheticalRecords})).map(x=>x.id)).toEqual(expectedLiveBaseline);
});
test("hypothetical independent products can pass without invented ratings",async()=>{
 expect(await fingerprint(historicalBioderma)).toBe(baselineRecords.find(r=>r.lookupId===biodermaId).formulaHash);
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
 const changed={...fixtureFormulas,[id]:{...fixtureFormulas[id],ingredients:[...fixtureFormulas[id].ingredients,"향료"]}};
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
 const id="lookup:bioderma:1474",r=registry.records.find(x=>x.lookupId===id),f=fixtureFormulas[id];
 const liveRows=await select();
 expect(await fingerprint(f)).toBe(r.formulaHash);
 const active=Boolean(formulas[id]);
 const product=getRoutineLookupProduct(id);
 const liveUsed=getRecheckExperienceProducts([{id,reaction:"comfortable"}],[],{[id]:{status:"consistent"}});
 const liveState=active?{active,offered:liveRows.some(x=>x.id===id)}:{
  active,offered:liveRows.some(x=>x.id===id),archive:archive.products[id],
  reason:archive.products[id].latestRecheck.reason,product,official:readOfficialFormula(null,product),
  used:liveUsed,experienceLookupId:liveUsed[0]?.experienceLookupId
 };
 const expectedHeldState={
  active:false,offered:false,archive:expect.objectContaining({eligibility:"review_only",currentlyActive:false}),
  reason:"full_formula_or_identity_unconfirmed",product:expect.objectContaining({id,volume:"200ml",formulaVerified:false}),
  official:null,used:[expect.objectContaining({id,volume:"200ml",catalogFormula:null})],experienceLookupId:undefined
 };
 expect(liveState).toEqual(active?{active:true,offered:true}:expectedHeldState);
 const historicalSelect=extra=>select({formulaData:fixtureFormulas,...extra});
 const rows=await historicalSelect(),p=rows.find(x=>x.id===id);
 expect(rows.map(x=>x.id)).toContain("lookup:aestura:1117");
 expect(p).toBeTruthy();expect(p.name).toBe(f.name);expect(p.volume).toBe("200ml");expect(p.formulaHash).toBe(await fingerprint(f));
 expect(p.formulaHash).toBe(r.formulaHash);expect(p.manufacturerFinish).toBeNull();expect(p.hydrationLevel).toBeNull();expect(p.tolerability).toBe("unconfirmed");expect(p.sensitivitySafe).toBe(false);
 expect(getRoutineLookupProduct(id)?.id).toBe(id);expect(getProductById(id)).toBeUndefined();
 const light=await historicalSelect({inputs:{...inputs,context:{...inputs.context,careNeeds:{lightTextureNeed:8}}}});
 expect(light[0].id).toBe("lookup:aestura:1117");expect(light.find(x=>x.id===id)?.comparison).toBe("not_comparable");
 expect((await historicalSelect({strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).map(x=>x.id)).not.toContain(id);
 expect((await historicalSelect({inputs:{...inputs,context:{...inputs.context,isSensitive:true}}}))).toEqual([]);
 const clock=jest.spyOn(Date,"now").mockReturnValue(now);
 try{const collected=getRecheckExperienceProducts([{id,reaction:"comfortable"}],[],{[id]:{status:"consistent"}});
  expect(collected).toHaveLength(1);expect(collected[0].id).toBe(id);expect(collected[0].volume).toBe("200ml");
  const liveFormula=collected[0].catalogFormula;
  expect(active?await fingerprint(liveFormula):liveFormula).toBe(active?r.formulaHash:null);
  // Historical fixture only, restored immediately; exercise the original
  // exact experience path without changing the live eligibility state.
  const previous=formulas[id];
  formulas[id]=f;
  let historicalUsed;
  try{historicalUsed=getRecheckExperienceProducts([{id,reaction:"comfortable"}],[],{[id]:{status:"consistent"}});}
  finally{if(previous)formulas[id]=previous;else delete formulas[id];}
  expect(historicalUsed).toHaveLength(1);
  expect(historicalUsed[0]).toMatchObject({id,volume:"200ml"});
  expect(await fingerprint(historicalUsed[0].catalogFormula)).toBe(r.formulaHash);
  expect(formulas[id]).toBe(previous);
  const restored=readOfficialFormula(null,getRoutineLookupProduct(id),now);
  expect(restored).toBe(active?previous:null);
  expect(getRecheckExperienceProducts([{id}],[],{[id]:{status:"never_used"}})).toEqual([]);
 }finally{clock.mockRestore();}
});

test("related held pack size blocks an otherwise eligible independent basic product",async()=>{
 const id="lookup:aestura:1117",f=formulas[id];
 const prior={lookupId:"lookup:aestura:historical-pack-fixture",name:f.name,brand:"에스트라",category:"cream",volume:"300ml",fullIngredients:[...f.ingredients],catalogAudit:{status:"recheck_hold"}};
 expect((await select()).map(x=>x.id)).toContain(id);
 expect((await select({strictApprovals:[prior]})).map(x=>x.id)).not.toContain(id);
});

test("previous legacy basic record cannot ignore a new explicit safety or fact conflict",async()=>{
 const e=require("../data/catalogQualificationEvidence.json");
 const id="lookup:aestura:1117",row=e[id];
 expect((await select()).map(r=>r.id)).toContain(id);
 for(const changed of [{...row,observations:{...row.observations,confirmedAdverseReaction:true}},{...row,facts:{...row.facts,role:{...row.facts.role,unresolvedConflict:true}}}]){
  expect((await select({evidenceData:{...e,[id]:changed}})).some(r=>r.id===id)).toBe(false);
 }
});
