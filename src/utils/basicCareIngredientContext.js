// Exact identity correction, not a safety or concentration conclusion.
// SCCS/1575/16 identifies phenoxyethanol as a distinct preservative.
// https://pubmed.ncbi.nlm.nih.gov/27825833/
const labelName=x=>typeof x==="string"?x.normalize("NFKC").trim().replace(/\s*\([\d,.]+\s*(?:ppm|ppb|ppt|%)\)\s*$/iu,"").trim():"";
// Evaluation-only aliases; never rewrite label arrays or formula fingerprints.
// Exact ingredient names, not fuzzy substring matches. Standard names reference:
// https://kcia.or.kr/cid/search/ingd_list.php (Korean cosmetic ingredient dictionary).
const inciAliases=new Map(Object.entries({
 "glycerin":"글리세린","propanediol":"프로판다이올","butylene glycol":"부틸렌글라이콜",
 "panthenol":"판테놀","betaine":"베타인","sodium hyaluronate":"소듐하이알루로네이트",
 "squalane":"스쿠알란","cetearyl alcohol":"세테아릴알코올",
 "caprylic/capric triglyceride":"카프릴릭/카프릭트라이글리세라이드",
 "pentaerythrityl tetraethylhexanoate":"펜타에리스리틸테트라에틸헥사노에이트",
 "hydrogenated poly(c6-14 olefin)":"하이드로제네이티드폴리(C6-14올레핀)",
 "helianthus annuus (sunflower) seed oil":"해바라기씨오일","helianthus annuus seed oil":"해바라기씨오일",
 "hydrogenated vegetable oil":"하이드로제네이티드식물성오일","mineral oil":"미네랄오일","paraffinum liquidum":"미네랄오일",
 "sodium cocoyl glycinate":"소듐코코일글라이시네이트","sodium cocoyl isethionate":"소듐코코일이세티오네이트",
 "sodium lauroyl glutamate":"소듐라우로일글루타메이트","sodium methyl cocoyl taurate":"소듐메틸코코일타우레이트",
 "cocamidopropyl betaine":"코카미도프로필베타인","coco-betaine":"코코베타인","lauryl betaine":"라우릴베타인",
 "decyl glucoside":"데실글루코사이드","coco-glucoside":"코코-글루코사이드","lauryl glucoside":"라우릴글루코사이드",
 "alcohol":"에탄올","ethanol":"에탄올","alcohol denat.":"변성알코올","denatured alcohol":"변성알코올","ethyl alcohol":"에탄올",
 "glycolic acid":"글라이콜릭애씨드","lactic acid":"락틱애씨드","mandelic acid":"만델릭애씨드","gluconolactone":"글루코노락톤",
 "benzoyl peroxide":"벤조일퍼옥사이드","tranexamic acid":"트라넥사믹애씨드","alpha-arbutin":"알파-알부틴",
 "ascorbic acid":"아스코빅애씨드","3-o-ethyl ascorbic acid":"3-O-에틸아스코빅애씨드","ascorbic acid polypeptide":"아스코빅애씨드폴리펩타이드",
 "menthol":"멘톨","camphor":"캄파","papain":"파파인","bromelain":"브로멜라인","terpinen-4-ol":"4-터피네올",
 "succinic acid":"석시닉애씨드","hydrolyzed sponge":"하이드롤라이즈드해면","t-butyl alcohol":"t-부틸알코올",
 "citral":"시트랄","geraniol":"제라니올","eugenol":"유제놀","coumarin":"쿠마린",
 "melaleuca alternifolia (tea tree) leaf oil":"티트리잎오일","melaleuca alternifolia leaf oil":"티트리잎오일",
 "lavandula angustifolia (lavender) oil":"라벤더오일","lavandula angustifolia oil":"라벤더오일",
 "rosmarinus officinalis (rosemary) leaf oil":"로즈마리잎오일","rosmarinus officinalis leaf oil":"로즈마리잎오일",
 "mentha piperita (peppermint) oil":"페퍼민트오일","mentha piperita oil":"페퍼민트오일",
 "citrus aurantium bergamia (bergamot) fruit oil":"베르가모트오일","citrus aurantium bergamia fruit oil":"베르가모트오일",
 "citrus limon (lemon) peel oil":"레몬껍질오일","citrus limon peel oil":"레몬껍질오일",
 "citrus aurantium dulcis (orange) peel oil":"오렌지껍질오일","citrus aurantium dulcis peel oil":"오렌지껍질오일",
 "rosa damascena flower oil":"다마스크장미꽃오일"
}));
export function basicCareInciAlias(x){
 const key=labelName(x).toLowerCase().replace(/\s+/gu," ");
 return inciAliases.get(key)??null;
}
export function matchesBasicCareSupport(x,pattern){
 // Preserve existing exact Korean support rules; only explicitly mapped
 // INCI labels extend them. A mixture or unknown identity is not a match.
 if(typeof x!=="string")return false;
 const alias=basicCareInciAlias(x);
 return pattern.test(x)||(alias!==null&&pattern.test(alias));
}

export function isExactPhenoxyethanol(x){
 return /^(?:페녹시에탄올|phenoxyethanol|2-phenoxyethanol)$/iu.test(labelName(x));
}
// Functional-active review routing, not a claim that these ingredients are
// inherently unsafe or that bakuchiol is chemically a retinoid. Product-specific
// concentration, purpose and tolerance remain unconfirmed. References:
// https://health.ec.europa.eu/publications/kojic-acid_en (SCCS/1637/21 corrigendum)
// https://pubmed.ncbi.nlm.nih.gov/29947134/ (bakuchiol photoageing trial)
// https://pubmed.ncbi.nlm.nih.gov/38564402/ (limitations of clinical literature).
export function hasAdditionalFunctionalActive(x){
 return /^(?:코직애씨드|kojic acid|바쿠치올|bakuchiol)$/iu.test(labelName(x));
}
export function matchesBasicCareCaution(x,pattern){
 return !isExactPhenoxyethanol(x)&&(hasAdditionalFunctionalActive(x)||matchesBasicCareSupport(x,pattern));
}
// Investigation routing only. Unknown concentration stays unknown. No route
// is a new eligibility rule or a statement of finished-product tolerability.
export function contextualIngredientReview(ingredients,pattern,exposure="unknown"){
 return ingredients.filter(x=>matchesBasicCareSupport(x,pattern)||hasAdditionalFunctionalActive(x)).map(label=>{
  const name=labelName(label);
  const canonical=basicCareInciAlias(label)??name;
  const explicit=label.normalize("NFKC").match(/\(([\d,.]+)\s*(ppm|ppb|ppt|%)\)\s*$/iu);
  const quantity=explicit?{value:Number(explicit[1].replace(/,/g,"")),unit:explicit[2].toLowerCase()}:null;
  const family=isExactPhenoxyethanol(label)?"distinct_preservative":
   hasAdditionalFunctionalActive(label)?"functional_active_review":
   /^(?:에탄올|ethanol|변성알코올|alcohol denat\.?)$/iu.test(canonical)?"alcohol":
   /향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃).*(?:오일|oil)/iu.test(canonical)?"fragrance_or_sensitization_signal":
   /레티놀|레티날|retinoid|retinol|retinal|벤조일퍼옥사이드|하이드롤라이즈드해면|스피큘|spicule/iu.test(canonical)?"special_active":
   /살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|파파인|브로멜라인|석시닉애씨드/iu.test(canonical)?"exfoliation_or_ph_review":
   /아스코빅애씨드폴리펩타이드|3-O-에틸아스코빅애씨드/iu.test(canonical)?"vitamin_c_derivative_review":
   /트라넥사믹|알파-알부틴|아스코빅애씨드/iu.test(canonical)?"functional_active_review":"other_caution_review";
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
