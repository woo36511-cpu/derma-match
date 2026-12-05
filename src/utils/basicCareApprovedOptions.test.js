import {createHash} from "crypto";
import registry from "../data/basicCareRecommendationApprovals.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import {getRoutineLookupProduct} from "./routineLookup";
import {canOfferBasicCare,selectReviewedBasicCare} from "./basicCareApprovedOptions";
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},
 routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const now=Date.parse("2026-12-06T12:00:00Z");
const select=(extra={})=>selectReviewedBasicCare({inputs,confirmation,fingerprint,now,...extra});
test("actual current verified formulas produce two separate basic recommendations, not scored products",async()=>{
 const rows=await select();
 expect(rows.map(x=>x.id)).toEqual(registry.records.map(x=>x.lookupId));
 for(const r of rows){expect(getRoutineLookupProduct(r.id)?.id).toBe(r.id);expect(r.hydrationLevel).toBeNull();expect(r.texture).toBeNull();expect(r.tolerability).toBe("unconfirmed");expect(r.sensitivitySafe).toBe(false);}
});
test("unknown, adverse context, existing routine or allergy excludes the separate recommendation",async()=>{
 for(const c of [undefined,{}, {...confirmation,adult:false},{...confirmation,sensitive:true},{...confirmation,activeSkinProblem:true},{...confirmation,knownAllergies:["example"]}])expect(await select({confirmation:c})).toEqual([]);
 for(const i of [{...inputs,safety:{blocked:true}},{...inputs,routineReview:{safetyBlocked:true}},{...inputs,context:{...inputs.context,isSensitive:true}},{...inputs,context:{...inputs.context,troubleScore:1}},{...inputs,retained:[{category:"cream"}]},{...inputs,slotReviews:{cream:{irritation:true}}}]){expect(canOfferBasicCare(i)).toBe(false);expect(await select({inputs:i})).toEqual([]);}
});
test("changed formula, existing held approval, hash failure, duplicate record and avoided product fail closed",async()=>{
 const id=registry.records[0].lookupId;
 const changed={...formulas,[id]:{...formulas[id],ingredients:[...formulas[id].ingredients,"향료"]}};
 expect((await select({formulaData:changed})).map(x=>x.id)).not.toContain(id);
 expect((await select({strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).map(x=>x.id)).not.toContain(id);
 expect(await select({fingerprint:async()=>null})).toEqual([]);
 expect((await select({records:[...registry.records,registry.records[0]]})).map(x=>x.id)).not.toContain(id);
 expect((await select({inputs:{...inputs,routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set([id])}}}})).map(x=>x.id)).not.toContain(id);
});
