import {fingerprint} from "../../scripts/qualification/evaluate.mjs";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import daily from "./dailyBasicCareReview";
import practical from "./practicalBasicCareReview";
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
const id="lookup:fixture:daily",sourceUrl="https://example.test/daily",now=Date.parse("2026-12-21T01:00:00+09:00");
const f={name:"가상 데일리 토너",category:"toner",sourceUrl,checkedAt:"2026-12-20",ingredients:["정제수","향료"]};
const p={id,name:f.name,brand:"가상",category:f.category,officialUrl:sourceUrl,sourceMarket:"KR"};
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const record=daily.buildRecord({id,listing:p,formula:f,hash:fingerprint(f),now});
const selectBand=(opts,band)=>selectReviewedBasicCare({...opts,inputs:{...opts.inputs,context:{...opts.inputs.context,level:({dry:3,balanced:5,oily:8})[band],mainConcern:band==='oily'?'oiliness':'none'}},confirmation:{...opts.confirmation,dry:band==='dry'}});
const options={inputs,confirmation,records:[record],listingData:{products:[p]},formulaData:{[id]:f},evidenceData:{},alternateData:{},strictApprovals:[],fingerprint:async f=>fingerprint(f),resolveProduct:()=>p,catalogProduct:()=>undefined,now};
test("missing size and directions allow a restricted daily candidate without fabricated scores",async()=>{
 const rows=await selectReviewedBasicCare(options);
 expect(rows).toHaveLength(1);
 expect(rows[0]).toMatchObject({id,volume:null,directions:null,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false,cautionIngredients:["향료"]});
 for(const extra of [
  {confirmation:{...confirmation,sensitive:true}},
  {confirmation:{...confirmation,knownAllergies:["향료"]}},
  {inputs:{...inputs,context:{...inputs.context,ownedProductIds:new Set([id])}}},
  {records:[record,record]},
  {records:[{...record,dailyReview:{...record.dailyReview,cautionIngredients:[]}}]},
  {records:[{...record,volume:"100ml"}]},
  {evidenceData:{[id]:{lookupId:id,formulaHash:fingerprint(f),confirmedAdverseReaction:true}}},
  {resolveProduct:()=>({...p,officialUrl:"https://example.test/other"})}
 ])expect(await selectReviewedBasicCare({...options,...extra})).toEqual([]);
});
test("planner gates actual runtime and refuses an unresolved experience identity",async()=>{
 const args={registry:{records:[]},formulas:{[id]:f},listings:options.listingData,evidenceById:{},occupiedCheck:()=>false,select:records=>selectReviewedBasicCare({...options,records}),selectTarget:(records,band)=>selectBand({...options,records},band),experienceCheck:async()=>false,experienceUnavailableCheck:async()=>true,allowPractical:true,allowDailyMinimum:true,now};
 expect((await proposeBasicCareApprovals(args)).added).toEqual([record]);
 expect((await proposeBasicCareApprovals({...args,experienceUnavailableCheck:async()=>false})).added).toEqual([]);
 expect((await proposeBasicCareApprovals({...args,select:async()=>[]})).added).toEqual([]);
});

test("daily formula scope is eligible in ordinary adult bands, but an unknown profile remains unknown",async()=>{
 for(const band of ["dry","balanced","oily"]){
  const rows=await selectBand(options,band);
  expect(rows).toHaveLength(1);
  expect(rows[0].formulaFit).toMatchObject({band,match:"unconfirmed",clinicalEfficacyValidated:false});
 }
 const old=daily.buildRecord({id,listing:p,formula:f,hash:fingerprint(f),now,legacyDryScope:true});
 expect(await selectBand({...options,records:[old]},"oily")).toEqual([]);
 expect(await selectBand({...options,records:[old]},"dry")).toHaveLength(1);
 expect(await selectBand({...options,records:[{...record,dailyReview:undefined}]},"oily")).toEqual([]);
 expect(await selectBand({...options,confirmation:{...confirmation,sensitive:true}},"oily")).toEqual([]);
});

test("optional skin target without verified texture does not delay safe daily eligibility",async()=>{
 const e={lookupId:id,formulaHash:fingerprint(f),facts:{skinTarget:{value:"oily",quote:"지성 피부 권장",sourceUrl,sourceType:"official_domestic_product_page",checkedAt:"2026-12-20",verification:"reviewed"}}};
 const proposed=daily.buildRecord({id,listing:p,formula:f,hash:fingerprint(f),evidence:e,now});
 expect(proposed.scope).toBe(record.scope);
 for(const band of ["dry","balanced","oily"]){
  const rows=await selectBand({...options,records:[proposed],evidenceData:{[id]:e}},band);
  expect(rows).toHaveLength(1);
  expect(rows[0].publicEvidence.confidence.measuredPersonalFit).toBe(false);
 }
 const restricted={...e,facts:{skinTarget:{...e.facts.skinTarget,quote:"지성 피부 전용"}}};
 expect(await selectBand({...options,records:[proposed],evidenceData:{[id]:restricted}},"dry")).toEqual([]);
 expect(await selectBand({...options,records:[proposed],evidenceData:{[id]:{...e,confirmedAdverseReaction:true}}},"oily")).toEqual([]);
});

test("verified exfoliating cleanser requires special-use review rather than ordinary category inference",()=>{
 const actualId="listed:6ecd42abffa6a7ad7fc98a7d";
 const formula=verifiedFormulas[actualId];
 // The reviewed formula may be reverified after this test was authored.
 // Anchor to its actual verification timestamp; preserve the future-date veto.
 const checkedAt=Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(formula.checkedAt)?formula.checkedAt+"T00:00:00+09:00":formula.checkedAt);
 expect(Number.isFinite(checkedAt)).toBe(true);
 const actualNow=checkedAt+1;
 const listing={id:actualId,name:formula.name,brand:"퓨리토 서울",category:formula.category,officialUrl:formula.sourceUrl,volume:formula.volume,sourceMarket:"KR"};
 expect(fingerprint(formula)).toBe("3ddf6492240ab17c6c8a7cb81ddd561bb74de0be516d7b4b749f3939ab0e91d5");
 expect(daily.assess({id:actualId,listing,formula,hash:fingerprint(formula),now:checkedAt-1})).toMatchObject({review:null,reason:"daily_current_formula_review"});
 expect(practical.assess({id:actualId,formula,hash:fingerprint(formula),now:checkedAt-1})).toMatchObject({review:null,reason:"formula_or_category_invalid"});
 expect(daily.assess({id:actualId,listing,formula,hash:fingerprint(formula),now:actualNow})).toMatchObject({review:null,reason:"special_use_outside_daily_scope"});
 expect(practical.assess({id:actualId,formula,hash:fingerprint(formula),now:actualNow})).toMatchObject({review:null,reason:"special_use_review"});
 const simple={...f,category:"cleanser",name:"Ordinary gel cleanser",ingredients:["정제수","글리세린","소듐코코일이세티오네이트"]};
 const ordinary={...p,name:simple.name,category:simple.category};
 expect(daily.assess({id,listing:ordinary,formula:simple,hash:fingerprint(simple),now}).review).not.toBeNull();
 expect(practical.assess({id,formula:simple,hash:fingerprint(simple),now}).reason).not.toBe("special_use_review");
 const english={...simple,name:"Gentle exfoliating gel cleanser"};
 expect(daily.assess({id,listing:{...ordinary,name:english.name},formula:english,hash:fingerprint(english),now}).reason).toBe("special_use_outside_daily_scope");
 expect(practical.assess({id,formula:english,hash:fingerprint(english),now}).reason).toBe("special_use_review");
});
