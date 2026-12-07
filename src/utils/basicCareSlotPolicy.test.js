import {isExactPhenoxyethanol, contextualIngredientReview, cleansingInvestigationRoute} from "./basicCareIngredientContext";
import {createHash} from "crypto";
import {basicCareScopeBySlot,expandedBasicCareGate,expandedBasicCareKnownBlocker} from "./basicCareSlotPolicy";
import {selectReviewedBasicCare,canOfferBasicCare} from "./basicCareApprovedOptions";
import {compareBasicCareRecommendations} from "./compareMoisturizerRecommendations";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidence from "../data/catalogQualificationEvidence.json";
import registry from "../data/basicCareRecommendationApprovals.json";
const now=Date.parse("2026-12-06T12:00:00Z");
const checkedAt="2026-12-05T00:00:00Z";
const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
async function fixture(slot){
 const id="lookup:fixture:"+slot,sourceUrl="https://example.com/"+slot;
 const f={name:slot==="cleanser"?"테스트 젤 클렌저":"테스트 기본 "+slot,category:slot,volume:"100ml",sourceUrl,checkedAt,hydrationSignal:slot!=="cleanser",ingredients:slot==="cleanser"?["정제수","소듐코코일글리시네이트"]:["정제수","글리세린"]};
 const h=await fingerprint(f);
 const p={id,name:f.name,category:slot,volume:f.volume,officialUrl:sourceUrl,brand:"테스트"};
 const fact=(value)=>({value,quote:"synthetic fixture only",sourceUrl,checkedAt,sourceType:"official_domestic_product_page",verification:"reviewed"});
 const e={lookupId:id,formulaHash:h,facts:{facialUse:fact("face"),useDirections:fact(slot==="cleanser"?"얼굴에 마사지한 뒤 물로 헹굼":"얼굴에 펴 바름"),role:fact(slot==="cleanser"?"cleansing":"hydration"),texture:fact("light")},observations:{}};
 const r={lookupId:id,name:f.name,volume:f.volume,sourceUrl,formulaHash:h,checkedAt,sourceClass:"official_domestic_product_page",scope:basicCareScopeBySlot[slot],status:"reviewed_basic",hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false,manufacturerPurpose:"synthetic fixture only",categoryReview:{formulaHash:h,reviewedAt:checkedAt,ordinaryUseConfirmed:true,unresolvedCautions:false,availabilityConfirmed:true,format:slot==="cleanser"?"gel":"leave_on",rinseOff:slot==="cleanser"}};
 const args={inputs,confirmation,records:[r],listingData:{products:[p],discontinued:[]},formulaData:{[id]:f},evidenceData:{[id]:e},strictApprovals:[],fingerprint,resolveProduct:()=>p,catalogProduct:()=>undefined,now};
 return {id,f,p,e,r,args};
}
test.each(["cleanser","toner","serum"])("reviewed %s scope admits only matching evidence and never fills unknown scores",async slot=>{
 const {id,f,e,r,args}=await fixture(slot);
 const rows=await selectReviewedBasicCare(args);
 expect(rows).toHaveLength(1);
 expect(rows[0]).toMatchObject({id,slot,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(rows[0].manufacturerFinish).toBe(slot==="cleanser"?null:"light");
 const attempts=[
  {...args,records:[{...r,scope:undefined}]},
  {...args,records:[{...r,categoryReview:{...r.categoryReview,unresolvedCautions:true}}]},
  {...args,listingData:{products:[{...args.listingData.products[0],availabilityReason:"official_discontinued_confirmed"}]}},
  {...args,evidenceData:{[id]:{...e,observations:{availabilityStatus:"discontinued"}}}},
  {...args,records:[{...r,categoryReview:undefined}]},
  {...args,strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]},
  {...args,evidenceData:{[id]:{...e,formulaHash:"stale"}}},
  {...args,evidenceData:{[id]:{...e,facts:{...e.facts,facialUse:null}}}},
  {...args,formulaData:{[id]:{...f,ingredients:[...f.ingredients,"향료"]}}},
  {...args,inputs:{...inputs,context:{...inputs.context,suppressedSlots:new Set([slot])}}},
  {...args,inputs:{...inputs,retained:[{category:slot}]}},
  {...args,inputs:{...inputs,slotReviews:{[slot]:{irritation:true}}}},
  {...args,confirmation:{...confirmation,sensitive:true}},
  {...args,confirmation:{...confirmation,knownAllergies:["example"]}},
  {...args,catalogProduct:()=>({id:15})}
 ];
 for(const a of attempts)expect(await selectReviewedBasicCare(a)).toEqual([]);
 for(const availability of ["일시 품절","SOLD OUT","품절; 단종 여부 미확인","구매 가능 여부 미확인"]){
  expect(await selectReviewedBasicCare({...args,records:[{...r,categoryReview:{...r.categoryReview,availabilityConfirmed:false}}],listingData:{products:[{...args.listingData.products[0],isAvailable:false,availabilityReason:"out_of_stock"}]},evidenceData:{[id]:{...e,observations:{availability}}}})).toHaveLength(1);
 }
 expect(canOfferBasicCare({...inputs,context:{...inputs.context,requestedSlots:[slot]}},slot)).toBe(true);
});
test("rinse-off and leave-on are never interchangeable; AHA caution, deep cleansing and other formats fail closed",async()=>{
 const {f,e,r}=await fixture("cleanser");
 const pass={slot:"cleanser",record:r,formula:f,evidence:e,directions:e.facts.useDirections.value,now};
 expect(expandedBasicCareGate(pass)).toBe(true);
 for(const v of [{...pass,directions:"얼굴에 펴 바름"},{...pass,formula:{...f,name:"테스트 클렌징 오일"}},{...pass,evidence:{...e,observations:{officialCaution:"AHA 사용 시 주의"}}},{...pass,evidence:{...e,facts:{...e.facts,role:{quote:"딥 클렌징 폼"}}}},{...pass,formula:{...f,ingredients:["정제수","글리세린"]}}])expect(expandedBasicCareGate(v)).toBe(false);
 const toner=await fixture("toner");
 expect(expandedBasicCareGate({slot:"toner",record:toner.r,formula:toner.f,evidence:toner.e,directions:"물로 헹굼",now})).toBe(false);
});
test("current actual held candidates remain excluded without a reviewed scope; no synthetic approval data is stored",async()=>{
 const ids=registry.records.filter(r=>r.status==="reviewed_basic").map(r=>r.lookupId);
 expect(ids).toContain("lookup:aestura:1117");
 expect(ids.some(id=>id.startsWith("lookup:fixture:"))).toBe(false);
 const etude="lookup:etude:42427",bioderma="lookup:bioderma:1330";
 for(const id of [etude,bioderma]){
  const f=formulas[id],e=evidence[id];
  const r={formulaHash:e.formulaHash,categoryReview:{formulaHash:e.formulaHash,reviewedAt:checkedAt,ordinaryUseConfirmed:true,unresolvedCautions:false,availabilityConfirmed:true,format:id===etude?"foam":"gel",rinseOff:true}};
  expect(expandedBasicCareGate({slot:"cleanser",record:r,formula:f,evidence:e,directions:e.facts.useDirections.value,now})).toBe(false);
 }
});
test("same-slot comparison excludes other product groups and keeps cleanser performance unknown",()=>{
 const rows=[{id:"c",slot:"cleanser",manufacturerFinish:"light"},{id:"t",slot:"toner",manufacturerFinish:"rich"},{id:"s",slot:"serum",manufacturerFinish:"light"}];
 const c=compareBasicCareRecommendations({slot:"cleanser",newOptions:rows,context:{finishPreference:"light"}});
 expect(c.map(x=>x.id)).toEqual(["c"]);expect(c[0].comparison).toBe("not_requested");expect(c[0].overallFit).toBeNull();
 const t=compareBasicCareRecommendations({slot:"toner",newOptions:rows,context:{finishPreference:"rich"}});
 expect(t.map(x=>x.id)).toEqual(["t"]);expect(t[0].comparison).toBe("matches");
});

// Explicit special-use cues and no-rinse statements must not pass just because
// the ordinary cleansing or hydration label was also present.
test("special-use directions, functional labels and spicule signals fail closed",async()=>{
 const {f,e,r}=await fixture("cleanser");
 const pass={slot:"cleanser",record:r,formula:f,evidence:e,directions:e.facts.useDirections.value,now};
 expect(expandedBasicCareGate(pass)).toBe(true);
 for(const variant of [
 {...pass,directions:"얼굴에 물로 마사지하며 헹굴 필요 없이 닦아냅니다"},
 {...pass,directions:"물로 헹굼. 팩으로 사용 가능"},
 {...pass,evidence:{...e,observations:{officialFunctionality:"미백 기능성"}}},
 {...pass,formula:{...f,ingredients:[...f.ingredients,"하이드롤라이즈드해면"]}},
 {...pass,formula:{...f,name:"스피큘 젤 클렌저"}}
 ])expect(expandedBasicCareGate(variant)).toBe(false);
});

test("reviewed standalone milk is allowed only with explicit same-SKU ordinary rinse-off evidence",async()=>{
 const {id,f,e,r}=await fixture("cleanser");
 const formula={...f,name:"테스트 클렌징 밀크",ingredients:["정제수","글리세린","데실글루코사이드"]};
 const record={...r,categoryReview:{...r.categoryReview,lookupId:id,sourceUrl:f.sourceUrl,format:"milk",standaloneUseConfirmed:true,standaloneEvidence:{sourceUrl:f.sourceUrl,imageUrl:"https://example.com/detail.jpg",quote:"이중 세안 없이 한 번에",checkedAt}}};
 const pass={slot:"cleanser",record,formula,evidence:e,directions:"얼굴에 마사지하고 미온수로 헹굼",now};
 expect(expandedBasicCareGate(pass)).toBe(true);
 for(const v of [
 {...pass,record:{...record,categoryReview:{...record.categoryReview,standaloneUseConfirmed:false}}},
 {...pass,record:{...record,categoryReview:{...record.categoryReview,standaloneEvidence:{...record.categoryReview.standaloneEvidence,sourceUrl:"https://example.com/other"}}}},
 {...pass,record:{...record,categoryReview:{...record.categoryReview,standaloneEvidence:{...record.categoryReview.standaloneEvidence,quote:"부드러운 밀크"}}}},
 {...pass,directions:"미온수 없이 닦고 헹굼"},
 {...pass,directions:"미온수로 헹굼. 2차 세안 필수"},
 {...pass,formula:{...formula,name:"테스트 미셀라 클렌징 밀크"}},
 {...pass,formula:{...formula,ingredients:[...formula.ingredients,"향료"]}}
 ])expect(expandedBasicCareGate(v)).toBe(false);
});

test("exact preservative identity is not ethanol, without allowing a real alcohol or unrelated caution",async()=>{
 const {id,f,p,e,r,args}=await fixture("cleanser");
 const make=async ingredient=>{
  const formula={...f,ingredients:[...f.ingredients,ingredient]},h=await fingerprint(formula);
  return {...args,formulaData:{[id]:formula},evidenceData:{[id]:{...e,formulaHash:h}},records:[{...r,formulaHash:h,categoryReview:{...r.categoryReview,formulaHash:h}}],resolveProduct:()=>p};
 };
 expect(isExactPhenoxyethanol("페녹시에탄올")).toBe(true);
 expect(isExactPhenoxyethanol("페녹시에탄올(0.5%)")).toBe(true);
 expect(isExactPhenoxyethanol("에탄올")).toBe(false);
 for(const x of ["페녹시에탄올","페녹시에탄올(0.5%)"])expect(await selectReviewedBasicCare(await make(x))).toHaveLength(1);
 for(const x of ["에탄올","변성알코올","향료","글루코노락톤","파파인"])expect(await selectReviewedBasicCare(await make(x))).toEqual([]);
 expect(await selectReviewedBasicCare({...await make("페녹시에탄올"),confirmation:{...confirmation,sensitive:true}})).toEqual([]);
});
test("generic cleanser requires reviewed exact format proof; cannot bypass oil, water, usage or hash",async()=>{
 const {id,f,e,r}=await fixture("cleanser");
 const formula={...f,name:"테스트 클렌저"},h=await fingerprint(formula);
 const review={...r.categoryReview,formulaHash:h,lookupId:id,sourceUrl:f.sourceUrl,formatEvidence:{sourceUrl:f.sourceUrl,formulaHash:h,sourceType:"official_domestic_product_page",verification:"reviewed",value:"gel",quote:"젤 제형",checkedAt}};
 const record={...r,formulaHash:h,categoryReview:review};
 const pass={slot:"cleanser",record,formula,evidence:{...e,formulaHash:h},directions:e.facts.useDirections.value,now};
 expect(expandedBasicCareGate(pass)).toBe(true);
 expect(expandedBasicCareGate({...pass,record:{...record,categoryReview:{...review,formatEvidence:undefined}}})).toBe(false);
 expect(expandedBasicCareGate({...pass,record:{...record,categoryReview:{...review,formatEvidence:{...review.formatEvidence,formulaHash:"wrong"}}}})).toBe(false);
 expect(expandedBasicCareGate({...pass,record:{...record,categoryReview:{...review,formatEvidence:{...review.formatEvidence,sourceUrl:"https://example.com/other"}}}})).toBe(false);
 expect(expandedBasicCareGate({...pass,formula:{...formula,name:"테스트 클렌징 오일"}})).toBe(false);
 expect(expandedBasicCareGate({...pass,formula:{...formula,name:"테스트 클렌징 워터"}})).toBe(false);
 expect(expandedBasicCareGate({...pass,directions:"얼굴에 펴 바름"})).toBe(false);
});
test("real held products: context separates identities, concentrations and oil roles without approving",()=>{
 const p=formulas["lookup:pevonia:697"],v=formulas["lookup:numbuzin:59"];
 const flags=contextualIngredientReview(p.ingredients,/에탄올/iu,"unknown");
 expect(flags).toHaveLength(1);expect(flags[0]).toMatchObject({family:"distinct_preservative",quantity:null,approvalEffect:"none"});
 expect(contextualIngredientReview(v.ingredients,/아스코빅애씨드/iu,"leave_on")[0].family).toBe("vitamin_c_derivative_review");
 const rows=contextualIngredientReview(["티트리잎오일(200ppm)","살리실릭애씨드"],/티트리|살리실/iu,"unknown");
 expect(rows[0].quantity).toEqual({value:200,unit:"ppm"});expect(rows[1].quantity).toBeNull();
 for(const id of ["lookup:bioderma:1263","lookup:bioderma:1329"]){
  expect(cleansingInvestigationRoute(formulas[id],evidence[id].facts)).toBe("oil_rinse_role_review");
  expect(registry.records.some(x=>x.lookupId===id&&x.status==="reviewed_basic")).toBe(false);
 }
 expect(cleansingInvestigationRoute({name:"클렌징 워터"})).toBe("micellar_water_role_review");
 expect(registry.records.some(x=>x.lookupId==="lookup:pevonia:697"&&x.status==="reviewed_basic")).toBe(false);
});

test("audit and actual policy distinguish generic format from known oil/water and preservative from alcohol",()=>{
 const f=formulas["lookup:anua:330"];
 expect(expandedBasicCareKnownBlocker({slot:"cleanser",formula:f})).toBeNull();
 const g={name:"테스트 젤 클렌저",category:"cleanser",ingredients:["정제수","데실글루코사이드","페녹시에탄올"]};
 expect(expandedBasicCareKnownBlocker({slot:"cleanser",formula:g})).toBeNull();
 expect(expandedBasicCareKnownBlocker({slot:"cleanser",formula:{...g,ingredients:[...g.ingredients,"에탄올"]}})).toBe("ingredient_caution");
 for(const name of ["클렌징 오일","클렌징 워터","센시비오 H2O"])expect(expandedBasicCareKnownBlocker({slot:"cleanser",formula:{...g,name}})).toBe("cleanser_format_outside_policy");
});
