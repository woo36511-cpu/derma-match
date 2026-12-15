// Review-only expansion audit. No catalog writes, no scores, no runtime activation.
import {createHash} from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidence from "../data/catalogQualificationEvidence.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import basic from "../data/basicCareRecommendationApprovals.json";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retailLookup from "../data/retailRoutineLookup.json";
import listedSources from "../data/listedFormulaSources.json";
import {products} from "../data/products";
import qualificationListings from "./qualificationListings";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import {isDiscontinued} from "./discontinuedProducts";
import qualificationAvailabilityBlocked from "./qualificationAvailabilityBlocked";
import {getRoutineLookupProduct,getCanonicalRoutineProductId} from "./routineLookup";
import {getProductById} from "./productCatalog";
import {relatedBasicCareApprovalConflict} from "./relatedBasicCareApprovalConflict";
import {expandedBasicCareGate,basicCareScopeBySlot} from "./basicCareSlotPolicy";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import functional from "./qualificationFunctionalReview";
import functionalRecords from "./qualificationFunctionalReviewRecords";

const hash=f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const normalized=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
const categories=["cleanser","toner","serum","moisturizer"];
const caution=/향료|fragrance|parfum|리모넨|리날룰|limonene|linalool|시트랄|제라니올|유제놀|쿠마린|에탄올|변성알코올|alcohol denat|레티놀|레티날|retinoid|retinol|retinal|살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|벤조일퍼옥사이드|트라넥사믹|알파-알부틴|아스코빅애씨드|멘톨|캄파|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질).*(?:오일|oil)/iu;
const humectant=/^(글리세린|프로판다이올|부틸렌글라이콜|판테놀|베타인|소듐하이알루로네이트)$/u;
const emollient=/^(펜타에리스리틸테트라에틸헥사노에이트|하이드로제네이티드폴리\(C6-14올레핀\)|카프릴릭\/카프릭트라이글리세라이드|해바라기씨오일|하이드로제네이티드식물성오일|세테아릴알코올|스쿠알란|미네랄오일)$/u;
const surfactant=/코코일|라우로일|미리스토일|코카미도프로필베타인|코코베타인|라우릴베타인|글루코사이드|설포석시네이트|이세티오네이트|글루타메이트|타우레이트|설페이트|코코암포|아미노프로필/iu;
const special=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|딥\s*클렌징|모공|미백|레티|여드름|트러블|팩\s*투\s*폼|클레이|떡솝|미스트|버블/iu;
const alternateCleanser=/클렌징\s*오일|미셀라|클렌징\s*워터|클렌징\s*밀크|리무버/iu;
const listingData=qualificationListings(base,expansion,retailLookup,listedSources);
const listingMap=new Map(listingData.products.map(p=>[p.id,p]));
const discontinued=new Set((listingData.discontinued??[]).map(p=>p.id));
const strictIds=new Set(approvals.map(p=>p.lookupId));
const proposedIds=new Set(basic.records.filter(p=>p.status==="reviewed_basic").map(p=>p.lookupId));
// Date-only official checks use the same KST day as the runtime policy.
const dateOK=(v,now)=>{const d=Date.parse(typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v+"T00:00:00+09:00":v);return Number.isFinite(d)&&d<=now&&now-d<=90*86400000;};
test("official domestic review date is current from KST midnight, not UTC midnight",()=>{
 const now=Date.parse("2026-12-06T07:00:00+09:00");
 expect(dateOK("2026-12-06",now)).toBe(true);
 expect(dateOK("2026-12-07",now)).toBe(false);
 expect(dateOK("2026-12-06T08:00:00+09:00",now)).toBe(false);
 expect(dateOK("2026-08-01",now)).toBe(false);
 expect(dateOK("invalid",now)).toBe(false);
});
function inspect({id,f,p,e,existing,duplicate,relatedConflict,alreadyProposed,excluded,functionalReviewRecord,now=Date.now()}){
 const blocked=[],missing=[];
 if(existing)blocked.push("existing_approval_or_hold");
 if(duplicate)blocked.push("existing_catalog_alias_or_identity");
 if(relatedConflict)blocked.push(relatedConflict);
 if(alreadyProposed)blocked.push("existing_basic_proposal");
 if(excluded||!p||qualificationAvailabilityBlocked(p,e)||(p.sourceMarket&&p.sourceMarket!=="KR"))blocked.push("inactive_or_out_of_scope");
 if(!f||!categories.includes(f.category))blocked.push("category_not_in_first_wave");
 if(!f||!p||p.id!==id||p.name!==f.name||p.category!==f.category||!f.volume||p.volume!==f.volume||
 p.officialUrl!==f.sourceUrl||!/^https:\/\//.test(f.sourceUrl)||!dateOK(f.checkedAt,now)||
 !Array.isArray(f.ingredients)||!f.ingredients.length||f.ingredients.some(x=>typeof x!=="string"||!x.trim()))
  blocked.push("unconfirmed_current_domestic_formula");
 const h=f&&Array.isArray(f.ingredients)?hash(f):null;
 const functionalIssue=functional.functionalGap(functional.classifyFunctional({id,hash:h,evidence:e,reviewRecord:functionalReviewRecord}));
 if(functionalIssue)blocked.push(functionalIssue);
 if(!h||e?.lookupId!==id||e?.formulaHash!==h)missing.push("current_hash_evidence");
 const fact=k=>{const x=e?.facts?.[k];return e?.lookupId===id&&e?.formulaHash===h&&x?.sourceType==="official_domestic_product_page"&&
 x.verification==="reviewed"&&x.sourceUrl===f?.sourceUrl&&typeof x.quote==="string"&&x.quote.trim()&&dateOK(x.checkedAt,now)?x.value:null;};
 if(fact("facialUse")!=="face")missing.push("official_face_use");
 if(typeof fact("useDirections")!=="string"||!fact("useDirections").trim())missing.push("official_use_directions");
 if(fact("role")!==(f?.category==="cleanser"?"cleansing":"hydration"))missing.push("official_basic_role");
 if(special.test(f?.name??""))blocked.push("special_use_requires_separate_review");
 if(f?.category==="cleanser"&&alternateCleanser.test(f.name))blocked.push("alternate_cleanser_format_requires_separate_review");
 const ingredients=Array.isArray(f?.ingredients)?f.ingredients.filter(x=>typeof x==="string"):[];
 const signals=ingredients.filter(x=>caution.test(x));
 if(signals.length)blocked.push("ingredient_caution_unresolved");
 if(f?.category==="cleanser"){
  if(!ingredients.some(x=>surfactant.test(x)))missing.push("basic_cleansing_formula_support");
 }else{
  if(!ingredients.some(x=>humectant.test(x))||f?.hydrationSignal!==true)missing.push("basic_hydration_formula_support");
  if(f?.category==="moisturizer"&&!ingredients.some(x=>emollient.test(x)))missing.push("basic_emollient_support");
 }
 return {id,name:f?.name,volume:f?.volume,category:f?.category,formulaHash:h,sourceUrl:f?.sourceUrl,blocked,missing,
  status:blocked.length?"blocked":missing.length?"needs_evidence":"manual_basic_review_candidate",
  unknown:["actual_tolerability","measured_finish",f?.category==="cleanser"?"post_rinse_comfort":"measured_hydration"],
  approvalEffect:"none",productionEffect:"none",sensitivitySafe:false,hydrationLevel:null};
}
function sameApprovedBasicFormula(id,f){
 return basic.records.some(r=>r.status==="reviewed_basic"&&r.lookupId!==id&&formulas[r.lookupId]&&
 normalized(formulas[r.lookupId].name)===normalized(f.name)&&formulas[r.lookupId].category===f.category&&
 JSON.stringify(formulas[r.lookupId].ingredients)===JSON.stringify(f.ingredients));
}
function actual(id,f){
 const p=listingMap.get(id);
 const resolved=getRoutineLookupProduct(id);
 const canonical=getCanonicalRoutineProductId(id);
 const duplicate=Boolean(getProductById(id)||(resolved&&String(resolved.id)!==id)||
  (canonical!=null&&String(canonical)!==id)||products.some(x=>
   normalized(x.name)===normalized(f.name)&&normalized(x.volume)===normalized(f.volume)));
 const row=inspect({id,f,p,e:evidence[id],functionalReviewRecord:functionalRecords[id],existing:strictIds.has(id),duplicate,
  relatedConflict:relatedBasicCareApprovalConflict({lookupId:id,formula:f,listing:p,approvals,formulas}),
  alreadyProposed:proposedIds.has(id),excluded:discontinued.has(id)||!p||!resolved||Boolean(p&&(isDiscontinued(p)||getAdultFacialScopeIssue(p)))});
 // Same-formula alternate pack sizes are not new products for the approval queue.
 if(sameApprovedBasicFormula(id,f))row.blocked.push("existing_basic_formula_other_pack");
 const slot=f.category==="moisturizer"?"cream":f.category;
 const e=evidence[id],directions=e?.facts?.useDirections?.value;
 // A synthetic declaration is used only to exercise the production gate, never
 // to assert actual reviewer decisions.
 if(!row.blocked.length&&!row.missing.length&&slot!=="cream"){
  const format=slot==="cleanser"?(/폼|거품|foam/iu.test(f.name)?"foam":/젤|gel/iu.test(f.name)?"gel":null):"leave_on";
  const hypothetical={formulaHash:row.formulaHash,categoryReview:{formulaHash:row.formulaHash,reviewedAt:new Date().toISOString(),ordinaryUseConfirmed:true,unresolvedCautions:false,format,rinseOff:slot==="cleanser"}};
  if(!expandedBasicCareGate({slot,record:hypothetical,formula:f,evidence:e,directions}))row.blocked.push("actual_runtime_slot_gate_rejects_even_hypothetical_review");
 }
 if(!row.blocked.length&&slot!=="cream")row.missing.push("explicit_category_safety_review");
 row.status=row.blocked.length?"blocked":row.missing.length?"needs_evidence":"manual_basic_review_candidate";
 return row;
}
test("real catalog four-category basic-care review queue: no approval or fabricated score",()=>{
 const before=JSON.stringify({formulas,evidence,approvals,basic});
 const rows=Object.entries(formulas).filter(([,f])=>categories.includes(f.category)).map(([id,f])=>actual(id,f));
 const counts=Object.fromEntries(categories.map(c=>[c,{total:0,blocked:0,needs_evidence:0,manual_basic_review_candidate:0}]));
 for(const x of rows){counts[x.category].total++;counts[x.category][x.status]++;
  expect(x.approvalEffect).toBe("none");expect(x.productionEffect).toBe("none");expect(x.hydrationLevel).toBeNull();expect(x.sensitivitySafe).toBe(false);

 }
 const apothe=rows.find(x=>x.id==="listed:d5c9f38df60393e5e18fd70a");
 expect(apothe).toBeDefined();
 expect(apothe.blocked).toContain("functional_identity_review_pending");
 expect(apothe.status).toBe("blocked");
 const candidates=rows.filter(x=>x.status==="manual_basic_review_candidate");
 expect(candidates.every(x=>!functional.functionalGap(functional.classifyFunctional({id:x.id,hash:x.formulaHash,evidence:evidence[x.id],reviewRecord:functionalRecords[x.id]})))).toBe(true);
 for(const x of candidates){
  expect(x.blocked).toEqual([]);
  expect(x.missing).toEqual([]);
  expect(x.unknown).toContain("actual_tolerability");
 }
 const aliases=rows.filter(r=>["lookup:etude:42424","lookup:etude:42452"].includes(r.id));
 expect(aliases.every(x=>x.blocked.includes("existing_catalog_alias_or_identity"))).toBe(true);
 const proposed=rows.filter(r=>r.id==="lookup:aestura:1117");
 expect(proposed).toHaveLength(1);
 expect(proposed[0].blocked).toContain("existing_basic_proposal");
 expect(JSON.stringify({formulas,evidence,approvals,basic})).toBe(before);
 console.log("BASIC_CARE_EXPANSION_REVIEW "+JSON.stringify({counts,candidates:rows.filter(x=>x.status==="manual_basic_review_candidate"),
  missingCounts:Object.fromEntries([...new Set(rows.flatMap(x=>x.missing))].map(k=>[k,rows.filter(x=>!x.blocked.length&&x.missing.includes(k)).length])),nextCandidates:rows.filter(x=>x.status==="needs_evidence").sort((a,b)=>a.missing.length-b.missing.length||a.id.localeCompare(b.id)).map(({id,name,category,volume,formulaHash,sourceUrl,missing})=>({id,name,category,volume,formulaHash,sourceUrl,missing}))}));
});
test("hypothetical research candidates never grant approval; wrong formula, prior hold, contraindication and missing use fail closed",()=>{
 const id="lookup:test:1",sourceUrl="https://example.com/item",now=Date.parse("2026-12-06T12:00:00Z"),checkedAt="2026-12-05T00:00:00Z";
 for(const category of categories){
  const f={name:"일반 기초 제품",category,volume:"100ml",sourceUrl,checkedAt,hydrationSignal:true,ingredients:category==="cleanser"?["정제수","소듐코코일글리시네이트"]:["정제수","글리세린","스쿠알란"]};
  const p={id,name:f.name,category,volume:f.volume,officialUrl:sourceUrl};
  const facts=Object.fromEntries(Object.entries({facialUse:"face",useDirections:"얼굴에 사용",role:category==="cleanser"?"cleansing":"hydration"}).map(([k,value])=>[k,{value,sourceUrl,checkedAt,sourceType:"official_domestic_product_page",verification:"reviewed",quote:"synthetic fixture"}]));
  const e={lookupId:id,formulaHash:hash(f),facts};
  const args={id,f,p,e,now};
  expect(inspect(args).status).toBe("manual_basic_review_candidate");
  expect(inspect({...args,existing:true}).status).toBe("blocked");
  expect(inspect({...args,duplicate:true}).status).toBe("blocked");
  expect(inspect({...args,excluded:true}).status).toBe("blocked");
  expect(inspect({...args,e:{...e,formulaHash:"stale"}}).status).toBe("needs_evidence");
  const legacy={...e,observations:{functionalStatus:"미백 기능성 표시로 보이나 저해상도, 검토 필요"}};
  expect(inspect({...args,e:legacy}).blocked).toContain("functional_identity_review_pending");
  expect(inspect({...args,e:{...legacy,formulaHash:"stale"}}).blocked).not.toContain("functional_identity_review_pending");
  expect(inspect({...args,e:{...e,facts:{...facts,useDirections:null}}}).status).toBe("needs_evidence");
  expect(inspect({...args,f:{...f,ingredients:[...f.ingredients,"향료"]}}).status).toBe("blocked");
  expect(inspect(args).productionEffect).toBe("none");
 }
});

// Actual selector validation of the existing approved catalog; not a synthetic approval.
test("runtime review audit preserves actual approved options and excludes same-formula alternate pack from new work",async()=>{
 const now=Date.now(),inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const fingerprint=async f=>hash(f);
 const live=await selectReviewedBasicCare({inputs,confirmation,fingerprint,now});
 for(const p of live){expect(basic.records.some(r=>r.lookupId===p.id&&r.status==="reviewed_basic")).toBe(true);expect(p.hydrationLevel).toBeNull();expect(p.tolerability).toBe("unconfirmed");}
 const candidates=Object.entries(formulas).filter(([,f])=>categories.includes(f.category)).map(([id,f])=>actual(id,f));
 const alternate=candidates.find(r=>r.id==="lookup:bioderma:1503");
 expect(alternate).toBeDefined();
 expect(sameApprovedBasicFormula(alternate.id,formulas[alternate.id])).toBe(true);
 expect(alternate.blocked).toContain("existing_basic_formula_other_pack");
 const queueBySlot=Object.fromEntries(Object.keys(basicCareScopeBySlot).map(slot=>[slot,candidates.filter(r=>r.category===(slot==="cream"?"moisturizer":slot)&&r.status==="needs_evidence").sort((a,b)=>a.missing.length-b.missing.length||a.id.localeCompare(b.id)).slice(0,5)]));
 console.log("BASIC_CARE_RUNTIME_READINESS "+JSON.stringify({actualReviewedIds:live.map(x=>x.id),queueBySlot,approvalEffect:"none",productionEffect:"none"}));
});
