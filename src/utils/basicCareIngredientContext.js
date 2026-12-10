// Exact identity correction, not a safety or concentration conclusion.
// SCCS/1575/16 identifies phenoxyethanol as a distinct preservative.
// https://pubmed.ncbi.nlm.nih.gov/27825833/
const labelName=x=>typeof x==="string"?x.normalize("NFKC").trim().replace(/\s*\([\d,.]+\s*(?:ppm|ppb|ppt|%)\)\s*$/iu,"").trim():"";
export function isExactPhenoxyethanol(x){
 return /^(?:페녹시에탄올|phenoxyethanol|2-phenoxyethanol)$/iu.test(labelName(x));
}
export function matchesBasicCareCaution(x,pattern){
 return !isExactPhenoxyethanol(x)&&pattern.test(x);
}
// Investigation routing only. Unknown concentration stays unknown. No route
// is a new eligibility rule or a statement of finished-product tolerability.
export function contextualIngredientReview(ingredients,pattern,exposure="unknown"){
 return ingredients.filter(x=>pattern.test(x)).map(label=>{
  const name=labelName(label);
  const explicit=label.normalize("NFKC").match(/\(([\d,.]+)\s*(ppm|ppb|ppt|%)\)\s*$/iu);
  const quantity=explicit?{value:Number(explicit[1].replace(/,/g,"")),unit:explicit[2].toLowerCase()}:null;
  const family=isExactPhenoxyethanol(label)?"distinct_preservative":
   /^(?:에탄올|ethanol|변성알코올|alcohol denat\.?)$/iu.test(name)?"alcohol":
   /향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃).*(?:오일|oil)/iu.test(name)?"fragrance_or_sensitization_signal":
   /레티놀|레티날|retinoid|retinol|retinal|벤조일퍼옥사이드|하이드롤라이즈드해면|스피큘|spicule/iu.test(name)?"special_active":
   /살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|파파인|브로멜라인|석시닉애씨드/iu.test(name)?"exfoliation_or_ph_review":
   /아스코빅애씨드폴리펩타이드|3-O-에틸아스코빅애씨드/iu.test(name)?"vitamin_c_derivative_review":
   /트라넥사믹|알파-알부틴|아스코빅애씨드/iu.test(name)?"functional_active_review":"other_caution_review";
  return {label,name,family,quantity:Number.isFinite(quantity?.value)?quantity:null,exposure,
   needs:family==="distinct_preservative"?["ordinary_identity_and_product_review"]:
   ["individual_cautions","formulation_purpose","finished_product_context",...(family==="exfoliation_or_ph_review"?["concentration_and_ph"]:[])],
   approvalEffect:"none"};
 });
}
// This is a research route, not a recommendation slot. Oil and water must
// never silently replace a rinse-off primary cleanser.
export function cleansingInvestigationRoute(formula,facts={}){
 const name=formula?.name??"",d=facts.useDirections?.value??"";
 if(/클렌징\s*밤|cleansing\s*balm/iu.test(name))return "out_of_scope";
 if(/클렌징\s*오일|cleansing\s*oil/iu.test(name))return /유화|emulsif/iu.test(d)&&/헹구|헹굼|헹궈|rinse/iu.test(d)?"oil_rinse_role_review":"oil_usage_review";
 if(/미셀라|클렌징\s*워터|micellar|cleansing\s*water|\bH2O\b/iu.test(name))return "micellar_water_role_review";
 if(/클렌징\s*밀크|cleansing\s*milk/iu.test(name))return "milk_standalone_review";
 return "official_format_review";
}
