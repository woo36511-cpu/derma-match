import {getProductEvidenceStatus} from "./productEvidence";
import {getProductById,isProductAllowedForContext} from "./productCatalog";
import {getRecommendationBreakdown} from "./recommendationScoring";
import {basicCareSlots} from "./basicCareSlotPolicy";
import formulaFit from "./dailyFormulaFit";

const finishes=new Set(["light","medium","rich"]);
// Mirror the existing recommendation pool's cleanser subcategories. This does
// not add candidates outside the actual context-compatible pool.
export const isEstablishedProductInComparisonSlot=(product,slot)=>slot==="cleanser"
 ?["cleanser","gel_cleanser","cleansing_milk"].includes(product?.category):product?.category===slot;
// Ingredient presence is comparable when the formula is verified; it is not a potency ranking.
const relevantIngredient=/^(글리세린|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드|스쿠알란|다이메티콘|미네랄오일|카프릴릭\/카프릭트라이글리세라이드|콜레스테롤|피토스핑고신|세라마이드[\p{L}]+|나이아신아마이드|알란토인)$/u;
const ingredientsFor=p=>[...new Set((Array.isArray(p.fullIngredients)?p.fullIngredients:[]).map(s=>typeof s==="string"?s.normalize("NFKC").trim().replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,""):"").filter(s=>relevantIngredient.test(s)))];
const scoreFor=(p,context,slot)=>Number.isFinite(context.level)?getRecommendationBreakdown(p,context.level,{...context,slot}):null;
const preferenceFor=context=>finishes.has(context?.finishPreference)?context.finishPreference:
 Number.isFinite(context?.careNeeds?.lightTextureNeed)&&context.careNeeds.lightTextureNeed>=7?"light":null;

// Compare a shared descriptive attribute, not clinical superiority. The existing
// routine ranking remains the source of order for the established products.
export function compareBasicCareRecommendations({routine,newOptions=[],context={},getProduct=getProductById,slot="cream"}={}){
 if(!basicCareSlots.includes(slot))return [];
 const options=newOptions.filter(p=>(p.slot??"cream")===slot);
 if(!options.length)return [];
 const pref=slot==="cleanser"?null:preferenceFor(context);
 const selected=routine?.products?.[slot];
 const actualAlternatives=routine?.selectionEvidence?.[slot]?.alternatives??[];
 const fullIds=routine?.selectionEvidence?.[slot]?.comparisonCandidateIds;
 const candidateIds=Array.isArray(fullIds)?fullIds:actualAlternatives.map(a=>a.productId);
 const existing=[selected,...candidateIds.map(getProduct)].filter(Boolean);
 const seen=new Set(), rows=[];
 const avoids=id=>context.ownedProductIds?.has(id)||context.personalProductFeedback?.avoided?.has(id)||context.reactionProductId===id;
 for(const p of existing){
  if(seen.has(String(p.id))||!isEstablishedProductInComparisonSlot(p,slot)||avoids(p.id)||p.legacyLookupIds?.some(avoids)||!getProductEvidenceStatus(p).eligible||!isProductAllowedForContext(p,slot,context)||
   (context.isSensitive===true&&!p.sensitivitySafe))continue;
  seen.add(String(p.id));for(const id of p.legacyLookupIds??[])seen.add(String(id));
  const scored=scoreFor(p,context,slot);
  rows.push({id:p.id,name:p.name,volume:p.volume,kind:"established",finish:finishes.has(p.texture)?p.texture:null,finishBasis:"internal_reviewed_profile",
   ingredientSignals:ingredientsFor(p),formulaFit:p.evidence?.domesticFormulaVerified===true&&p.evidence?.fullIngredientsVerified===true?formulaFit.inferDailyFormulaFit({ingredients:p.fullIngredients,slot,context}):null,hydrationSupport:Number.isFinite(p.careProfile?.hydrationSupport)?p.careProfile.hydrationSupport:null,
   overallFit:scored?.total??null,experienceFit:scored?.parts?.collectedExperienceFit??null,...(slot==="sunscreen"&&{sunProtection:p.sunProtection??null})});
 }
 for(const p of options){
  if(seen.has(String(p.id))||avoids(p.id))continue;
  seen.add(String(p.id));
  rows.push({id:p.id,name:p.name,volume:p.volume,kind:"basic",finish:finishes.has(p.manufacturerFinish)?p.manufacturerFinish:null,finishBasis:finishes.has(p.manufacturerFinish)?"manufacturer_description":"unconfirmed",ingredientSignals:ingredientsFor(p),formulaFit:p.formulaFit??null,hydrationSupport:null,overallFit:null,experienceFit:null,option:p,...(slot==="sunscreen"&&{sunProtection:p.sunProtection??null})});
 }
 const compared=rows.map((r,index)=>({...r,index,comparison:!pref?"not_requested":!r.finish?"not_comparable":r.finish===pref?"matches":"differs"}));
 // Unknown does not displace a known match. Preserve existing order on ties,
 // and do not let new status itself increase priority.
 const order={matches:0,differs:1,not_comparable:2,not_requested:0};
 return compared.sort((a,b)=>order[a.comparison]-order[b.comparison]||a.index-b.index);
}

// Backward compatible name for the existing moisturizer interface.
export const compareMoisturizerRecommendations=args=>compareBasicCareRecommendations({...args,slot:"cream"});
