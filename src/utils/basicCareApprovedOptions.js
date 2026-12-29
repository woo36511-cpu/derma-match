import functionalReview from "./qualificationFunctionalReview";
import functionalRecords from "../data/qualificationFunctionalReviewRecords.json";
import registry from "../data/basicCareRecommendationApprovals.json";
import alternateEvidence from "../data/basicCareAlternateEvidence.json";
import factContract from "./basicCareEvidenceFacts";
import tiers from "./fieldEvidenceTiers";
import reviewEvidence from "./basicCareReviewEvidence";
import practical from "./practicalBasicCareReview";
import qualificationEvidenceBlocker from "./qualificationEvidenceBlocker";
import restoration from "./legacyBasicCareRestoration";
import daily from "./dailyBasicCareReview";
import formulaFit from "./dailyFormulaFit";
import quantitativeRanking from "./quantitativeRanking";
import publicComparison from "./publicProductComparison";
import formulas from "../data/verifiedRoutineFormulas.json";
import evidence from "../data/catalogQualificationEvidence.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retailLookup from "../data/retailRoutineLookup.json";
import listedSources from "../data/listedFormulaSources.json";
import qualificationListings from "./qualificationListings";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { isDiscontinued } from "./discontinuedProducts";
import qualificationAvailabilityBlocked from "./qualificationAvailabilityBlocked";
import cleanserUsageEvidence from "./cleanserUsageEvidence";
import { browserFingerprint } from "./provisionalCareCandidates";
import { getRoutineLookupProduct } from "./routineLookup";
import { getProductById } from "./productCatalog";
import { relatedBasicCareApprovalConflict } from "./relatedBasicCareApprovalConflict";
import { basicCareSlots, basicCareScopeBySlot, slotForBasicCareScope, formulaCategoryForSlot, expandedBasicCareGate } from "./basicCareSlotPolicy";

export const hasReviewedBasicCareRecords = registry.records.some(r=>r.status==="reviewed_basic");
export function availableBasicCareSlots(records=registry.records,context){
 return basicCareSlots.filter(slot=>records.some(r=>r.status==="reviewed_basic"&&slotForBasicCareScope(r.scope)===slot&&(!context||reviewEvidence.matchingTargetRecord(r,context.level))));
}

// Separate reviewed basic-care policy. Never feed unknown scores into the
// existing ranking engine or present unknown tolerability as low irritation.
const caution=/향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|에탄올|변성알코올|alcohol denat|레티놀|레티날|retinoid|retinol|retinal|살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|벤조일퍼옥사이드|트라넥사믹|알파-알부틴|아스코빅애씨드|멘톨|캄파|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질).*(?:오일|oil)/iu;
const humectant=/^(글리세린|프로판다이올|부틸렌글라이콜|판테놀|베타인|소듐하이알루로네이트)$/u;
const emollient=/^(펜타에리스리틸테트라에틸헥사노에이트|하이드로제네이티드폴리\(C6-14올레핀\)|카프릴릭\/카프릭트라이글리세라이드|해바라기씨오일|하이드로제네이티드식물성오일|세테아릴알코올|스쿠알란|미네랄오일)$/u;
const currentListings=qualificationListings(base,expansion,retailLookup,listedSources);
// Date-only reviewer records refer to the domestic (KST) calendar day.
const parseReviewDate=x=>Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);
const validDate=(x,now)=>Number.isFinite(parseReviewDate(x)) && parseReviewDate(x)<=now && now-parseReviewDate(x)<=90*86400000;
export function canOfferBasicCare({safety,context,routineReview,retained,slotReviews}={},slot="cream"){
 if(!basicCareSlots.includes(slot))return false;
 const category=formulaCategoryForSlot(slot);
 return safety?.blocked===false && routineReview?.safetyBlocked===false &&
 context?.isSensitive===false && context?.troubleScore===0 &&
 (['none','dehydration'].includes(context?.mainConcern)||(context?.mainConcern==='oiliness'&&context.level>=5)) &&
 reviewEvidence.band(context?.level)!==null &&
 Array.isArray(retained) && !retained.some(p=>p.category===slot||p.category===category) &&
 slotReviews && !slotReviews[slot]?.items?.length && !slotReviews[slot]?.irritation &&
 !context.irritated?.length && context.reactionProductId==null &&
 !context.reactionIngredientFamilies?.length && !context.suppressedSlots?.has(slot) &&
 (!context.requestedSlots?.length || context.requestedSlots.includes(slot)) &&
 !context.currentFamilies?.some(x=>["unknown","acid","retinoid","benzoyl","medicine"].includes(x));
}
export function confirmationAllowsBasicCare(c){
 return c?.adult===true && typeof c?.dry==='boolean' && c?.sensitive===false && c?.activeSkinProblem===false &&
 c?.irritated===false && c?.barrierCompromised===false && c?.priorProductReaction===false &&
 Array.isArray(c?.knownAllergies) && c.knownAllergies.length===0;
}
// Compare only a verified, relevant attribute. An unknown is not a score.
// A descriptive match may be highlighted; it does not establish global superiority.
export function rankBasicCareOptions(rows, context={}){
 const preference=Number.isFinite(context.careNeeds?.lightTextureNeed)&&context.careNeeds.lightTextureNeed>=7?"light":null;
 const classified=rows.map(row=>{if(row.comparisonEvidence){const [result]=tiers.compareDescriptivePreference([{eligible:true,evidence:row.comparisonEvidence}],"texture",preference);return {...row,comparison:result.comparison};}return {...row,comparison:!preference?"not_requested":row.manufacturerFinish===preference?"description_matches_preference":row.manufacturerFinish?"description_differs":"not_comparable"};});
 const order={description_matches_preference:0,not_comparable:1,description_differs:2,not_requested:0};
 const prior=(a,b)=>order[a.comparison]-order[b.comparison]||Number(Boolean(a.cautionIngredients?.length))-Number(Boolean(b.cautionIngredients?.length))||formulaFit.compareFormulaFit(a,b)||publicComparison.comparePublicTarget(a,b);
 const sorted=classified.sort((a,b)=>prior(a,b)||String(a.id).localeCompare(String(b.id)));
 return quantitativeRanking.refineQuantitativeTies(sorted,context,prior);
}
export async function selectReviewedBasicCare({inputs,confirmation,records=registry.records,
 listingData=currentListings,formulaData=formulas,evidenceData=evidence,alternateData=alternateEvidence,strictApprovals=approvals,
 fingerprint=browserFingerprint,resolveProduct=getRoutineLookupProduct,catalogProduct=getProductById,now=Date.now()}={}){
 if(!confirmationAllowsBasicCare(confirmation)||confirmation.dry!==(reviewEvidence.band(inputs?.context?.level)==='dry'))return [];
 const results=[];
 for(const r of records){
  const id=r.lookupId,slot=slotForBasicCareScope(r.scope),isPractical=r.practicalReview?.version===practical.VERSION,isDaily=r.dailyReview?.version===daily.VERSION;
  if((r.practicalReview&&!isPractical)||(r.dailyReview&&!isDaily)||(isPractical&&isDaily))continue;
  const limitedPolicy=isPractical||isDaily;
  if(slot==="sunscreen"&&!isDaily)continue;
  const legacy=r.legacyRestoration,strictMatches=strictApprovals.filter(x=>x.lookupId===id);
  const restoring=legacy!=null, candidateId=restoring?legacy.existingId:id;
  if(restoring&&(!limitedPolicy||!Number.isSafeInteger(candidateId)||candidateId<1||strictMatches.length!==1||strictMatches[0].id!==candidateId))continue;
  if(!restoring&&strictMatches.length)continue;
  const avoided=key=>inputs.routineReview.personalProductFeedback?.avoided?.has(key)||inputs.context.ownedProductIds?.has(key);
  if(avoided(id)||avoided(candidateId)||avoided(String(candidateId)))continue;

  if(!slot||!canOfferBasicCare(inputs,slot)||!reviewEvidence.matchingTargetRecord(r,inputs.context.level))continue;
  if(records.filter(x=>x.lookupId===id||(restoring&&x.legacyRestoration?.existingId===candidateId)).length!==1||r.status!=='reviewed_basic'||
   r.hydrationLevel!==null||r.texture!==null||r.tolerability!=='unconfirmed'||r.sensitivitySafe!==false||
   !validDate(r.checkedAt,now)||!['official_domestic_product_page','reviewed_domestic_alternate_sources'].includes(r.sourceClass))continue;
  // Normally an existing catalog ID is reserved. A separately reviewed
  // restoration may reuse exactly that numeric ID, not create a new identity.
  const resolved=resolveProduct(id),previousCatalog=restoring?catalogProduct(candidateId):null;
  if(!resolved||resolved.id!==candidateId||(!restoring&&catalogProduct(id)))continue;
  if(restoring&&(!previousCatalog||previousCatalog.id!==candidateId||previousCatalog.qualificationReviewBlock||
   previousCatalog.catalogAudit?.status!=='recheck_hold'||!previousCatalog.legacyLookupIds?.includes(id)||
   JSON.stringify(previousCatalog.catalogAudit)!==JSON.stringify(strictMatches[0].catalogAudit)))continue;
  const matches=listingData.products.filter(p=>p.id===id),p=matches[0],f=formulaData[id],e=evidenceData[id];
  if(matches.length!==1||!p||!f||qualificationAvailabilityBlocked(p,e)||isDiscontinued(p)||getAdultFacialScopeIssue(p)||
   (listingData.discontinued??[]).some(x=>x.id===id)||(p.sourceMarket&&p.sourceMarket!=='KR')||
   f.category!==formulaCategoryForSlot(slot)||p.category!==f.category||p.name!==f.name||r.name!==f.name||
   (isDaily?!daily.volumeCompatible(p.volume,f.volume,r.volume,resolved.volume):p.volume!==f.volume||r.volume!==f.volume||resolved.volume!==f.volume)||p.officialUrl!==f.sourceUrl||r.sourceUrl!==f.sourceUrl||
   resolved.name!==f.name||resolved.category!==f.category||(isDaily&&resolved.brand!==p.brand)||resolved.officialUrl!==f.sourceUrl||
   !/^https:\/\//.test(f.sourceUrl)||!validDate(f.checkedAt,now)||!Array.isArray(f.ingredients)||
   f.ingredients.some(x=>typeof x!=='string'||!x.trim()||(!limitedPolicy&&caution.test(x)))||functionalReview.additionalActiveReview(f.ingredients)||
   (!limitedPolicy&&slot==='cream'&&(!f.ingredients.some(x=>humectant.test(x))||!f.ingredients.some(x=>emollient.test(x))||f.hydrationSignal!==true))||(e&&(e.lookupId!==id||e.formulaHash!==r.formulaHash)) )continue;
  if(relatedBasicCareApprovalConflict({lookupId:id,formula:f,listing:p,approvals:strictApprovals,formulas:formulaData}))continue;
  let hash=null;try{hash=await fingerprint(f);}catch{continue;}
  if(!hash||hash!==r.formulaHash)continue;
  if(restoring){
   if(previousCatalog.link!==f.sourceUrl||previousCatalog.name!==p.name||previousCatalog.brand!==p.brand||previousCatalog.category!==slot||previousCatalog.volume!==f.volume||previousCatalog.evidence?.domesticFormulaVerified!==true||previousCatalog.evidence?.fullIngredientsVerified!==true||JSON.stringify(previousCatalog.fullIngredients)!==JSON.stringify(f.ingredients))continue;
   const expected=restoration.buildLegacyBasicRecord({old:strictMatches[0],listing:p,formula:f,id,hash,evidence:e,alternate:alternateData[id],functionalReviewRecord:functionalRecords[id],approvals:strictApprovals,formulas:formulaData,evidenceById:evidenceData,now,allowDailyMinimum:isDaily,legacyDryScope:r.scope===basicCareScopeBySlot[slot]});
   if(!expected||JSON.stringify(expected)!==JSON.stringify(r))continue;
  }
  if(Object.values(reviewEvidence.targetScopeBySlot).includes(r.scope)){
   const target=reviewEvidence.targetReview({id,formula:f,hash,evidence:e,now});
   if(!target||JSON.stringify(target)!==JSON.stringify(r.skinTargetReview))continue;
  }
  if(r.categoryReview?.basis==='derived_reviewed_official_facts_v1'){
   const derived=reviewEvidence.deriveCategoryReview({id,formula:f,hash,evidence:e,functionalReviewRecord:functionalRecords[id],now});
   if(!derived||JSON.stringify(derived)!==JSON.stringify(r.categoryReview))continue;
  }
  const resolvedFacts=factContract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate:alternateData[id],now});
  if(['canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict'].includes(resolvedFacts.reason)||qualificationEvidenceBlocker(e))continue;
  if(!limitedPolicy&&functionalReview.functionalGap(functionalReview.classifyFunctional({id,hash,evidence:e,reviewRecord:functionalRecords[id]})))continue;
  if(resolvedFacts.alternateUsed!==(r.sourceClass==="reviewed_domestic_alternate_sources"))continue;
  if(resolvedFacts.alternateUsed&&JSON.stringify(r.evidenceSources)!==JSON.stringify(factContract.basicCareFactProvenance(resolvedFacts.facts,resolvedFacts.graded)))continue;
  const fact=k=>resolvedFacts.facts[k]?.value??null;
  const directions=fact('useDirections');
  if(isDaily){
   const expected=daily.buildRecord({id,listing:p,formula:f,hash,evidence:e,alternate:alternateData[id],resolved:resolvedFacts,functionalReviewRecord:functionalRecords[id],now,legacyDryScope:r.scope===basicCareScopeBySlot[slot]});
   const {legacyRestoration,...withoutRestoration}=r;
   // A fresh verification of the identical formula must not invalidate an
   // immutable approval merely because its original verification date is older.
   // Both dates remain subject to the existing 90-day/future-date gates above.
   // Preserve exact equality for every other approval field, and never accept
   // a formula verification predating the approval's recorded verification.
   if(!expected||parseReviewDate(expected.checkedAt)<parseReviewDate(r.checkedAt)||
    JSON.stringify({...expected,checkedAt:r.checkedAt})!==JSON.stringify(withoutRestoration))continue;
   const {target,hold}=daily.dailyTarget({id,formula:f,hash,evidence:e,now});
   if(hold||(target&&!target.bands.includes(reviewEvidence.band(inputs.context.level))))continue;
  }else if(isPractical){
   const derived=practical.derive({id,formula:f,hash,evidence:e,resolved:resolvedFacts,functionalReviewRecord:functionalRecords[id],now});
   if(!derived||JSON.stringify(derived)!==JSON.stringify(r.practicalReview))continue;
   const expectedPurpose=resolvedFacts.facts.role?.quote??'현행 전성분 및 검증된 얼굴 사용법에 근거한 기본관리 용도 추정 (제조사 효능 확인 아님)';
   if(r.manufacturerPurpose!==expectedPurpose)continue;
   const target=reviewEvidence.targetReview({id,formula:f,hash,evidence:e,now});
   if(!target&&Object.hasOwn(e?.facts??{},'skinTarget'))continue;
   if(target&&!reviewEvidence.matchingTargetRecord(r,inputs.context.level))continue;
   if(target&&!target.bands.includes(reviewEvidence.band(inputs.context.level)))continue;
  }else if(fact('facialUse')!=='face'||fact('role')!==(slot==='cleanser'?'cleansing':'hydration')||typeof directions!=='string'||!directions.trim())continue;
  if(!limitedPolicy&&slot!=='cream'&&!expandedBasicCareGate({slot,record:r,formula:f,hash,lookupId:id,functionalReviewRecord:functionalRecords[id],evidence:{...e,facts:resolvedFacts.facts,observations:resolvedFacts.observations},directions,now}))continue;
  const fit=formulaFit.inferDailyFormulaFit({ingredients:f.ingredients,slot,context:inputs.context});
  const publicEvidence=publicComparison.readPublicComparison(resolvedFacts.graded,fit,slot,{id,formula:f,hash,evidence:e,now});
  const descriptor=publicEvidence.texture;
  const manufacturerFinish=descriptor?.value??null;
  const comparisonEvidence={descriptive:descriptor?{texture:descriptor}:{},conflicts:resolvedFacts.graded.conflicts};
  const evidenceGrades=Object.fromEntries(Object.entries(resolvedFacts.graded.fields).map(([key,values])=>[key,[...new Set(values.map(x=>x.tier))]]));
  results.push({id:candidateId,...(restoring&&{lookupId:id,restoredExistingId:candidateId}),slot,name:r.name,volume:r.volume,sourceUrl:r.sourceUrl,directions,manufacturerPurpose:r.manufacturerPurpose,manufacturerFinish,comparisonEvidence,evidenceGrades,publicEvidence,
   ...(slot==="cleanser"&&{cleanserUsageProfile:cleanserUsageEvidence.readUsageProfile({lookupId:id,formula:f,evidence:e,hash,now})}),
   ...(isPractical&&{practicalReview:r.practicalReview,cautionIngredients:r.practicalReview.cautionIngredients}),
   ...(isDaily&&{dailyReview:r.dailyReview,cautionIngredients:r.dailyReview.cautionIngredients,...(r.dailyReview.sunProtection?{sunProtection:r.dailyReview.sunProtection}:{})}),
   formulaFit:fit,formulaHash:hash,fullIngredients:f.ingredients,hydrationLevel:null,texture:null,tolerability:'unconfirmed',sensitivitySafe:false});
 }
 return rankBasicCareOptions(results,inputs.context);
}
