import {createHash} from "crypto";
import registry from "../data/basicCareRecommendationApprovals.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";

const ids=["listed:26dcabf5db4dd8d196f5c1a5","listed:c5fbfbab9ee2b2819a452f7d"];
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const now=Math.max(...ids.map(id=>Date.parse(formulas[id]?.checkedAt)))+60_000;
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const records=ids.map(id=>registry.records.find(r=>r.lookupId===id));
const select=(extra={})=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now,...extra});

test("exact real historical serum and toner approvals remain valid after identical current-formula verification",async()=>{
 const before=JSON.stringify({records,formulas});
 expect(records.every(Boolean)).toBe(true);
 const historical={...formulas},rechecked={...formulas};
 for(const r of records){
  const formula=formulas[r.lookupId];
  expect(await fingerprint(formula)).toBe(r.formulaHash);
  historical[r.lookupId]={...formula,checkedAt:r.checkedAt};
  expect(Date.parse(formula.checkedAt)).toBeGreaterThanOrEqual(Date.parse(r.checkedAt));
  rechecked[r.lookupId]=formula;
 }
 for(const [level,mainConcern] of [[3,"dehydration"],[5,"none"],[8,"oiliness"]]){
  const context={...inputs.context,level,mainConcern};
  const opts={inputs:{...inputs,context},confirmation:{...confirmation,dry:level===3}};
  const baseline=await select({...opts,formulaData:historical});
  const updated=await select({...opts,formulaData:rechecked});
  expect(baseline.map(r=>r.id).sort()).toEqual([...ids].sort());
  expect(updated).toEqual(baseline);
 }
 expect(JSON.stringify({records,formulas})).toBe(before);
 for(const id of ids){
  const f=rechecked[id];
  for(const altered of [
   {...f,checkedAt:"2026-12-20T00:00:00Z"},
   {...f,checkedAt:new Date(now+1).toISOString()},
   {...f,checkedAt:"invalid"},
   {...f,checkedAt:"2026-09-01T00:00:00Z"},
   {...f,ingredients:[...f.ingredients,"향료"]},
   {...f,volume:"1ml"}
  ]){
   expect((await select({formulaData:{...rechecked,[id]:altered}})).some(r=>r.id===id)).toBe(false);
  }
 }
 expect(await select({formulaData:rechecked,confirmation:{...confirmation,sensitive:true}})).toEqual([]);
 expect(await select({formulaData:rechecked,confirmation:{...confirmation,priorProductReaction:true}})).toEqual([]);
 expect(await select({formulaData:rechecked,records:records.map(r=>({...r,manufacturerPurpose:"tampered"}))})).toEqual([]);
 expect(await select({formulaData:rechecked,records:records.map(r=>({...r,checkedAt:"2026-09-01T00:00:00Z"}))})).toEqual([]);
});
