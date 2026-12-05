import {createHash} from "crypto";
import registry from "../data/basicCareRecommendationApprovals.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import {getRoutineLookupProduct} from "./routineLookup";
import {getProductById} from "./productCatalog";
import {getProductEvidenceStatus} from "./productEvidence";
import {canOfferBasicCare,selectReviewedBasicCare} from "./basicCareApprovedOptions";
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},
 routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const now=Date.parse("2026-12-06T12:00:00Z");
const select=(extra={})=>selectReviewedBasicCare({inputs,confirmation,fingerprint,now,...extra});
// Hypothetical non-duplicate catalog resolver only: do not count as live products.
const hypotheticalRecords=registry.records.map(r=>({...r,status:"reviewed_basic"}));
const independent={records:hypotheticalRecords,resolveProduct:id=>({...formulas[id],id,officialUrl:formulas[id].sourceUrl}),catalogProduct:()=>undefined};
const simulate=(extra={})=>select({...independent,...extra});
test("actual catalog: both Etude lookup aliases resolve to existing reviewed products, no new approvals",async()=>{
 expect(await select()).toEqual([]);
 for(const r of registry.records){
  const resolved=getRoutineLookupProduct(r.lookupId),p=getProductById(r.existingCatalogId),f=formulas[r.lookupId];
  expect(resolved?.id).toBe(r.existingCatalogId);
  expect(p.name).toBe(f.name);expect(p.volume).toBe(f.volume);
  expect(p.fullIngredients).toEqual(f.ingredients);
  expect(p.evidence.sources.some(s=>s.url===f.sourceUrl)).toBe(true);
  expect(getProductEvidenceStatus(p).eligible).toBe(true);
 }
 // Even if someone relabels the duplicate record as reviewed, the resolver blocks it.
 expect(await select({records:hypotheticalRecords})).toEqual([]);
});
test("hypothetical independent products can pass without invented ratings",async()=>{
 const rows=await simulate();
 expect(rows.map(x=>x.id)).toEqual(registry.records.map(x=>x.lookupId));
 for(const r of rows){expect(r.hydrationLevel).toBeNull();expect(r.texture).toBeNull();expect(r.tolerability).toBe("unconfirmed");expect(r.sensitivitySafe).toBe(false);}
});
test("unknown, adverse context, existing routine or allergy excludes the separate recommendation",async()=>{
 for(const c of [undefined,{}, {...confirmation,adult:false},{...confirmation,sensitive:true},{...confirmation,activeSkinProblem:true},{...confirmation,knownAllergies:["example"]}])expect(await simulate({confirmation:c})).toEqual([]);
 for(const i of [{...inputs,safety:{blocked:true}},{...inputs,routineReview:{safetyBlocked:true}},{...inputs,context:{...inputs.context,isSensitive:true}},{...inputs,context:{...inputs.context,troubleScore:1}},{...inputs,retained:[{category:"cream"}]},{...inputs,slotReviews:{cream:{irritation:true}}}]){expect(canOfferBasicCare(i)).toBe(false);expect(await simulate({inputs:i})).toEqual([]);}
});
test("changed formula, existing held approval, hash failure, duplicate record and avoided product fail closed",async()=>{
 const id=registry.records[0].lookupId;
 const changed={...formulas,[id]:{...formulas[id],ingredients:[...formulas[id].ingredients,"향료"]}};
 expect((await simulate({formulaData:changed})).map(x=>x.id)).not.toContain(id);
 expect((await simulate({strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).map(x=>x.id)).not.toContain(id);
 expect(await simulate({fingerprint:async()=>null})).toEqual([]);
 expect((await simulate({records:[...hypotheticalRecords,hypotheticalRecords[0]]})).map(x=>x.id)).not.toContain(id);
 expect((await simulate({inputs:{...inputs,routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set([id])}}}})).map(x=>x.id)).not.toContain(id);
});
