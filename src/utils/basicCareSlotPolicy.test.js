import {createHash} from "crypto";
import reviewEvidence from "./basicCareReviewEvidence";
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

test("functional states route consistently at runtime",async()=>{
 const {id,f,e,r,args}=await fixture("toner");
 for(const [label,pass] of [["기능성 심사/보고 N 표시",true],["미백 기능성 미확인",true],["기능성 심사 또는 보고 표시; 세부 기능 미확인",false],["미백·주름개선 이중 기능성 / 고시 해당 없음",false]]){
  const row={...e,observations:{functionalLabel:label}};
  expect(await selectReviewedBasicCare({...args,evidenceData:{[id]:row}})).toHaveLength(pass?1:0);
  expect(expandedBasicCareGate({slot:"toner",record:r,formula:f,evidence:row,directions:e.facts.useDirections.value,now})).toBe(pass);
 }
});

test("ordinary water-rinse milk is not lost in the audit queue due to escaped whitespace; no second-cleanse bypass",async()=>{
 const {f,e}=await fixture("cleanser");
 const formula={...f,name:"테스트 클렌징 밀크",ingredients:["정제수","글리세린","데실글루코사이드"]};
 const args={slot:"cleanser",formula,evidence:e,directions:"얼굴에 마사지한 후 미온수로 헹굼"};
 expect(expandedBasicCareKnownBlocker(args)).toBeNull();
 expect(expandedBasicCareKnownBlocker({...args,directions:args.directions+". 2차 세안 필수"})).toBe("second_cleanse_required");
 expect(expandedBasicCareKnownBlocker({...args,formula:{...formula,name:"미셀라 클렌징 밀크"}})).toBe("cleanser_format_outside_policy");
});

test("derived category review uses verified facts and is rechecked by the actual selector",async()=>{
 const {id,f,e,r,args}=await fixture("toner");
 const fact=(value,quote)=>({...e.facts.role,value,quote});
 const row={...e,facts:{...e.facts,routineFormat:fact("leave_on","공식 사용 형태"),precautions:fact("ordinary_use_precautions","이상 반응 시 사용 중단")}};
 const review=reviewEvidence.deriveCategoryReview({id,formula:f,hash:r.formulaHash,evidence:row,now});
 expect(review).toMatchObject({basis:"derived_reviewed_official_facts_v1",format:"leave_on",rinseOff:false});
 const options={...args,records:[{...r,categoryReview:review}],evidenceData:{[id]:row}};
 expect(await selectReviewedBasicCare(options)).toHaveLength(1);
 expect(await selectReviewedBasicCare({...options,records:[{...r,categoryReview:{...review,reviewNote:"tampered"}}]})).toEqual([]);
 const noPrecautions={...row,facts:{...row.facts,precautions:null}};
 expect(reviewEvidence.deriveCategoryReview({id,formula:f,hash:r.formulaHash,evidence:noPrecautions,now})).toBeNull();
 expect(await selectReviewedBasicCare({...options,evidenceData:{[id]:noPrecautions}})).toEqual([]);
 expect(reviewEvidence.deriveCategoryReview({id,formula:{...f,ingredients:[...f.ingredients,"향료"]},hash:r.formulaHash,evidence:row,now})).toBeNull();
});
test("non-dry basic scope requires explicit matching target and oily leave-on texture; never expands old approvals",async()=>{
 const {id,f,e,r,args}=await fixture("toner");
 const fact=(value,quote)=>({...e.facts.role,value,quote});
 const row={...e,facts:{...e.facts,skinTarget:fact("combination_oily","복합성 및 지성 피부")}};
 const skinTargetReview=reviewEvidence.targetReview({id,formula:f,hash:r.formulaHash,evidence:row,now});
 expect(skinTargetReview.bands).toEqual(["balanced","oily"]);
 const record={...r,scope:reviewEvidence.targetScopeBySlot.toner,skinTargetReview};
 const opts={...args,records:[record],evidenceData:{[id]:row},confirmation:{...confirmation,dry:false},inputs:{...inputs,context:{...inputs.context,level:8,mainConcern:"oiliness"}}};
 expect(await selectReviewedBasicCare(opts)).toHaveLength(1);
 expect(await selectReviewedBasicCare({...opts,records:[r]})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,confirmation:{...opts.confirmation,sensitive:true}})).toEqual([]);
 expect(await selectReviewedBasicCare({...opts,inputs:{...opts.inputs,context:{...opts.inputs.context,troubleScore:1}}})).toEqual([]);
 const noTexture={...row,facts:{...row.facts,texture:null}};
 expect(await selectReviewedBasicCare({...opts,evidenceData:{[id]:noTexture}})).toEqual([]);
 const balanced=reviewEvidence.targetReview({id,formula:f,hash:r.formulaHash,evidence:noTexture,now});
 expect(balanced.bands).toEqual(["balanced"]);
 expect(await selectReviewedBasicCare({...opts,records:[{...record,skinTargetReview:balanced}],evidenceData:{[id]:noTexture},inputs:{...opts.inputs,context:{...opts.inputs.context,level:5,mainConcern:"none"}}})).toHaveLength(1);
});
