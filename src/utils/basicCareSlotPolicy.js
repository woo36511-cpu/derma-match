import {matchesBasicCareCaution,matchesBasicCareSupport} from "./basicCareIngredientContext";
// Four-slot initial policy: adult dry basic care only. Unknown measures stay unknown.
export const basicCareScopeBySlot=Object.freeze({
 cream:"general_adult_dry_basic_moisturizing_only",
 cleanser:"general_adult_dry_basic_rinse_off_cleansing_only",
 toner:"general_adult_dry_basic_toner_hydration_only",
 serum:"general_adult_dry_basic_serum_hydration_only",
});
export const basicCareSlots=Object.freeze(["cleanser","toner","serum","cream"]);
export function slotForBasicCareScope(scope){
 return basicCareSlots.find(slot=>basicCareScopeBySlot[slot]===scope)??null;
}
export const formulaCategoryForSlot=slot=>slot==="cream"?"moisturizer":slot;
const ordinaryNameExclusion=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|딥\s*클렌징|모공|미백|레티|여드름|트러블|팩\s*투\s*폼|클레이|떡솝|미스트|버블|스팟|메이크업|눈가\s*전용|리무버|스피큘|spicule|리들\s*샷|reedle\s*shot|니들\s*샷/iu;
const alternateCleanser=/클렌징\s*오일|미셀라|클렌징\s*워터|클렌징\s*밀크|리무버|cleansing\s*(oil|milk|water)|micellar/iu;
const cautionSignal=/향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|에탄올|변성알코올|alcohol denat|레티놀|레티날|retinoid|retinol|retinal|살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|벤조일퍼옥사이드|트라넥사믹|알파-알부틴|아스코빅애씨드|멘톨|캄파|파파인|브로멜라인|4-터피네올|석시닉애씨드|하이드롤라이즈드해면|스피큘|spicule|t-부틸알코올|tert-butyl alcohol|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃).*(?:오일|oil)/iu;
const specialClaim=/\b(?:AHA|BHA|PHA|LHA)\b|각질\s*제거|필링|스크럽|딥\s*클렌징|미백|주름\s*개선|여드름|트러블\s*치료|팩\s*사용|팩으로|팩\s*겸용|팩\s*클렌저|팩\s*투\s*폼|스피큘|spicule|리들\s*샷|리무버/iu;
const humectant=/^(글리세린|프로판다이올|부틸렌글라이콜|판테놀|베타인|소듐하이알루로네이트)$/u;
const rinseSurfactant=/코코일|라우로일|미리스토일|코카미도프로필베타인|코코베타인|라우릴베타인|글루코사이드|설포석시네이트|이세티오네이트|글루타메이트|타우레이트|설페이트|코코암포|아미노프로필/iu;
const directionsWater=/미온수|온수|물|water/iu;
const directionsRinse=/헹구|헹굼|헹궈|헹굴|씻어|씻음|씻기|rinse/iu;
const noRinse=/헹굴\s*필요\s*(?:없|없이)|헹구지\s*(?:않|말)|(?:물|미온수|온수)\s*없이|씻어내지\s*(?:않|말)|no\s*rinse|without\s*rinsing/iu;
const cleanIngredient=x=>String(x).normalize("NFKC").trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,"");
const validDate=(value,now)=>{
 const d=Date.parse(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value+"T00:00:00+09:00":value);
 return Number.isFinite(d)&&d<=now&&now-d<=90*86400000;
};
// Audit only: identify known blockers before spending time on missing evidence.
// A null result is not approval; the real selector must still validate every gate.
export function expandedBasicCareKnownBlocker({slot,formula,evidence,directions}={}){
 if(!["cleanser","toner","serum"].includes(slot))return null;
 if(formula?.category!==formulaCategoryForSlot(slot)||!Array.isArray(formula.ingredients)||!formula.ingredients.length)return "formula_or_category_invalid";
 if(ordinaryNameExclusion.test(formula.name))return "special_use_name";
 if(formula.ingredients.some(x=>matchesBasicCareCaution(x,cautionSignal)))return "ingredient_caution";
 const o=evidence?.observations??{};
 const claims=[o.officialCaution,o.officialCautionQuote,o.internalCaution,o.caution,o.officialClaim,o.functionalLabel,o.officialFunctional,o.officialFunctionality,o.descriptiveTexture,evidence?.facts?.role?.quote,evidence?.facts?.useDirections?.quote,directions].filter(Boolean).join(" ");
 if(specialClaim.test(claims))return "special_use_claim";
 if(slot==="cleanser"){
  const milk=/클렌징\s*밀크|cleansing\s*milk/iu.test(formula.name);
  if((alternateCleanser.test(formula.name)&&!milk)||(milk&&/클렌징\s*오일|미셀라|클렌징\s*워터|리무버|cleansing\s*(oil|water)|micellar/iu.test(formula.name)))return "cleanser_format_outside_policy";
  if(/\bH2O\b/iu.test(formula.name))return "cleanser_format_outside_policy";
  if(!formula.ingredients.some(x=>matchesBasicCareSupport(x,rinseSurfactant)))return "rinse_surfactant_not_confirmed";
  if(typeof directions==="string"&&directions.trim()&&noRinse.test(directions))return "no_rinse_use";
  if(milk&&/1차\s*세안\s*(?:전용|후)|2차\s*세안\s*(?:필수|권장)|follow\s*with\s*a\s*second/iu.test(claims))return "second_cleanse_required";
 }else{
  if(formula.hydrationSignal!==true||!formula.ingredients.some(x=>matchesBasicCareSupport(cleanIngredient(x),humectant)))return "hydration_formula_support_missing";
  if(typeof directions==="string"&&directions.trim()&&directionsRinse.test(directions))return "rinse_off_not_leave_on";
 }
 return null;
}

// Reviewed declaration does not substitute for identity, official usage, or a caution review.
export function expandedBasicCareGate({slot,record,formula,evidence,directions,now=Date.now()}={}){
 if(!["cleanser","toner","serum"].includes(slot))return false;
 const review=record?.categoryReview;
 if(!review||review.formulaHash!==record.formulaHash||!validDate(review.reviewedAt,now)||
  review.ordinaryUseConfirmed!==true||review.unresolvedCautions!==false||
  formula?.category!==formulaCategoryForSlot(slot)||!Array.isArray(formula.ingredients)||!formula.ingredients.length||
  ordinaryNameExclusion.test(formula.name)||formula.ingredients.some(x=>matchesBasicCareCaution(x,cautionSignal)))return false;
 const o=evidence?.observations??{};
 const claims=[o.officialCaution,o.officialCautionQuote,o.internalCaution,o.caution,o.officialClaim,o.functionalLabel,o.officialFunctional,o.officialFunctionality,o.descriptiveTexture,evidence?.facts?.role?.quote,evidence?.facts?.useDirections?.quote,directions].filter(Boolean).join(" ");
 if(specialClaim.test(claims))return false;
 if(slot==="cleanser"){
  if(!["foam","gel","milk"].includes(review.format)||review.rinseOff!==true||
    !directionsWater.test(directions)||!directionsRinse.test(directions)||noRinse.test(directions)||!formula.ingredients.some(x=>matchesBasicCareSupport(x,rinseSurfactant)))return false;
  if(review.format==="milk"){
   const proof=review.standaloneEvidence;
   // A reviewed water-rinse milk is not automatically an oil, remover, or no-rinse cleanser.
   // Require an explicit same-SKU manufacturer statement that double cleansing is not required.
   return /클렌징\s*밀크|cleansing\s*milk/iu.test(formula.name)&&!(/클렌징\s*오일|미셀라|클렌징\s*워터|리무버|cleansing\s*(oil|water)|micellar/iu.test(formula.name))&&
    review.lookupId===record.lookupId&&review.sourceUrl===formula.sourceUrl&&review.standaloneUseConfirmed===true&&
    proof?.sourceUrl===formula.sourceUrl&&/^https:\/\//.test(proof?.imageUrl??"")&&validDate(proof?.checkedAt,now)&&
    /이중\s*세안\s*없이|without\s*double\s*cleansing/iu.test(proof?.quote??"")&&
    !/1차\s*세안\s*(?:전용|후)|2차\s*세안\s*(?:필수|권장)|follow\s*with\s*a\s*second/iu.test(claims);
  }
  if(alternateCleanser.test(formula.name))return false;
  const expected=review.format==="foam"?/폼|거품|foam/iu:/젤|gel/iu;
  const other=review.format==="foam"?/젤|gel/iu:/폼|거품|foam/iu;
  if(expected.test(formula.name))return true;
  if(other.test(formula.name))return false;
  // An ordinary generic cleanser can use explicit same-SKU manufacturer
  // format evidence; its name alone is not evidence. All rinse/safety gates above remain.
  const proof=review.formatEvidence;
  return review.lookupId===record.lookupId&&review.sourceUrl===formula.sourceUrl&&
   proof?.sourceUrl===formula.sourceUrl&&proof?.formulaHash===record.formulaHash&&
   proof?.sourceType==="official_domestic_product_page"&&proof?.verification==="reviewed"&&
   proof?.value===review.format&&validDate(proof?.checkedAt,now)&&
   typeof proof?.quote==="string"&&expected.test(proof.quote)&&!other.test(proof.quote);
 }
 return review.format==="leave_on"&&review.rinseOff===false&&typeof directions==="string"&&directions.trim().length>0&&
  !directionsRinse.test(directions)&&formula.hydrationSignal===true&&formula.ingredients.some(x=>matchesBasicCareSupport(cleanIngredient(x),humectant));
}
