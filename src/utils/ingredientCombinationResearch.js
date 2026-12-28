import { getIngredientFamilies, hasIntensiveActives } from "./ingredientCompatibility";
// Research scope is essential: a tested co-formulation is not an arbitrary
// layered routine. No entry establishes individual efficacy or eligibility.
export const COMBINATION_RESEARCH_VERSION = "combination-research-v1";
const pubmed = id => "https://pubmed.ncbi.nlm.nih.gov/" + id + "/";
const AAD = "https://www.aad.org/public/everyday-care/skin-care-secrets/routine/safely-exfoliate-at-home";
const FDA = "https://www.fda.gov/cosmetics/cosmetic-ingredients/alpha-hydroxy-acids";

export const FORMULA_COMBINATION_RESEARCH = [
 {id:"glycerol_petrolatum",goal:"hydration",ingredients:["glycerol","petrolatum"],scope:"same_formula",grade:"human_component_comparison",
  sources:[pubmed(31532576)],finding:"건성 피부의 수분 공급과 수분 손실 억제 역할을 보완하는 배합 연구가 있어요.",
  limitation:"51명 전완·12시간 교차 연구. 이 제품의 농도, 얼굴에서의 효과 및 사용감은 검증되지 않았어요.",rolePreference:true},
 {id:"barrier_lipid_mixture",goal:"barrier",ingredients:["ceramide","cholesterol","free_fatty_acid"],scope:"same_formula",grade:"human_model_and_preclinical",
  sources:[pubmed(12482041),pubmed(8618046)],finding:"세라마이드와 콜레스테롤·유리지방산을 함께 배합한 장벽 연구가 있어요.",
  limitation:"손상 피부 모델과 특정 배합 비율에 대한 근거예요. 성분명만으로 최적 비율이나 장벽 회복을 확정하지 않아요.",rolePreference:false},
 {id:"niacinamide_txa",goal:"tone",ingredients:["niacinamide","tranexamic_acid"],testedPercent:{niacinamide:2,tranexamic_acid:2},scope:"same_formula",grade:"human_vehicle_controlled",
  sources:[pubmed(24033822)],finding:"나이아신아마이드와 트라넥사믹애씨드 복합 보습제의 피부톤 연구가 있어요.",
  limitation:"42명 성인 여성·8주·2%+2% 특정 처방과 자외선 차단 병행. 이 제품의 효과나 단일 성분 대비 시너지는 미확인.",rolePreference:false},
 {id:"niacinamide_nag",goal:"tone",ingredients:["niacinamide","n_acetyl_glucosamine"],testedPercent:{niacinamide:4,n_acetyl_glucosamine:2},scope:"same_formula",grade:"human_vehicle_controlled",
  sources:[pubmed(19845667),pubmed(17348991)],finding:"나이아신아마이드와 N-아세틸글루코사민 복합 처방의 피부톤 연구가 있어요.",
  limitation:"4%+2% 연구 처방의 결과예요. 별개 제품을 겹쳐 바르거나 동일 농도·효과라고 가정하지 않아요.",rolePreference:false},
 {id:"c_e_ferulic",goal:"antioxidant",ingredients:["ascorbic_acid","tocopherol","ferulic_acid"],scope:"same_formula",grade:"small_human_uv_challenge",
  sources:[pubmed(18603326),pubmed(16185284)],finding:"안정화된 비타민 C·E·페룰릭애씨드 복합 용액의 항산화·자외선 노출 연구가 있어요.",
  limitation:"특정 15% L-아스코빅애씨드·1% 알파토코페롤·0.5% 페룰릭애씨드 처방. 이 제품의 안정성·SPF·장기 효과는 미확인; 선크림 대체 불가.",rolePreference:false},
];

export const ADJUNCT_RESEARCH = {
 retinoid_moisturizer:{id:"retinoid_moisturizer",scope:"separate_products_adjuvant",grade:"human_randomized_drug_context",
  sources:[pubmed(22384983),pubmed(23135655),pubmed(24930436)],
  finding:"레티노이드 사용 중 보습제를 함께 사용한 인체시험에서 내약성이나 사용 지속에 도움이 된 결과가 있어요.",
  limitation:"아다팔렌·트레티노인 의약품 연구예요. 화장품 레티놀 및 임의 보습제의 효과를 직접 검증한 것은 아니에요."},
 exfoliant_moisturizer:{id:"exfoliant_moisturizer",scope:"general_support_guidance",grade:"dermatology_guidance",
  sources:[AAD],finding:"각질 관리 중에는 보습을 통해 피부 부담을 줄이는 기본 관리가 권장돼요.",
  limitation:"개별 제품 조합의 안전성을 보증하지 않으며 자극이 있으면 기존 안전 기준이 먼저예요."}
};

export const LAYER_RISK_RESEARCH = [
 {id:"exfoliant_retinoid",pair:["acid","retinoid"],action:"avoid_unreviewed_new_layers",grade:"guidance_and_formulation_specific_exception",
  sources:[AAD,pubmed(18452434),pubmed(10393518)],finding:"각질 관리제와 레티노이드의 자극 누적 주의. 특정 복합 처방 또는 시간 분리 연구는 임의 동시 사용의 검증이 아님."},
 {id:"exfoliant_benzoyl",pair:["acid","benzoyl"],action:"avoid_unreviewed_new_layers",grade:"dermatology_guidance",sources:[AAD,FDA],finding:"각질 관리 중 벤조일퍼옥사이드 사용은 건조·자극 부담을 높일 수 있음."},
 {id:"retinoid_benzoyl",pair:["retinoid","benzoyl"],action:"medical_or_formula_specific_only",grade:"human_drug_trials_and_stability",
  sources:[pubmed(9990414),pubmed(20967192),pubmed(19466959),pubmed(33825196)],
  finding:"일부 트레티노인 제형의 산화와 자극 문제, 안정화 제형 및 아다팔렌 고정 복합 의약품의 예외. 모든 레티노이드의 화학적 금기는 아님."},
 {id:"duplicate_intensive",action:"avoid_unreviewed_new_layers",grade:"conservative_risk_management",sources:[AAD,FDA],finding:"복수 각질제 또는 강한 활성성분을 새로 중복하는 경우의 보수적 정책. 농도·제형·빈도에 따라 달라짐."},
 {id:"intensive_vitamin_c_unknown",action:"avoid_unreviewed_new_layers",grade:"conservative_policy_not_direct_pair_evidence",sources:[AAD],
  finding:"강한 기능성·산성 비타민 C의 임의 병용을 피하는 기존 정책. 모든 비타민 C 유도체의 금기나 직접 임상 상호작용을 주장하지 않음."},
 {id:"known_high_intensity_overlap",action:"avoid_unreviewed_new_layers",grade:"conservative_policy_not_direct_pair_evidence",sources:[],
  finding:"이미 검수한 고강도 나이아신아마이드·비타민 C 제품의 동일 성분 중복을 피하는 정책. 보통 함량 중복의 절대 금기나 농도 합산 추정이 아님."},
 {id:"unknown_or_medicine",action:"preserve_existing_treatment_safety",grade:"conservative_policy_not_direct_pair_evidence",sources:[AAD],
  finding:"사용 중인 제품이나 치료 성분이 미확인일 때 새 강한 활성성분을 보수적으로 보류."},
 {id:"niacinamide_vitamin_c",action:"no_blanket_pair_block",grade:"insufficient_direct_pair_evidence",sources:[],
  finding:"일반 나이아신아마이드와 비타민 C는 현재 확인한 근거로 일괄 금기 또는 시너지 처리하지 않음."}
];

const normalize = x => String(x??"").normalize("NFKC").trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,"").toLowerCase();
const patterns={
 glycerol:/^(글리세린|글리세롤|glycerin|glycerol)$/iu,
 petrolatum:/^(페트롤라툼|petrolatum|white petrolatum)$/iu,
 ceramide:/^(?:세라마이드(?:엔피|에이피|이오피|엔에스|에이에스|이오에스|엔디에스|엔지|엔피에이치|[0-9]+)?|ceramide(?:\s+(?:np|ap|eop|ns|as|eos|nds|ng|[0-9]+))?)$/iu,
 cholesterol:/^(콜레스테롤|cholesterol)$/iu,
 free_fatty_acid:/^(리놀레익애씨드|리놀레산|팔미틱애씨드|팔미트산|스테아릭애씨드|스테아르산|linoleic acid|palmitic acid|stearic acid)$/iu,
 niacinamide:/^(나이아신아마이드|니아신아마이드|니코틴아마이드|niacinamide|nicotinamide)$/iu,
 tranexamic_acid:/^(트라넥사믹애씨드|트라넥삼산|tranexamic acid)$/iu,
 n_acetyl_glucosamine:/^(아세틸글루코사민|엔-아세틸글루코사민|n-acetyl glucosamine|n-acetylglucosamine|acetyl glucosamine|acetylglucosamine)$/iu,
 ascorbic_acid:/^(아스코빅애씨드|ascorbic acid|l-ascorbic acid)$/iu,
 tocopherol:/^(토코페롤|tocopherol|alpha-tocopherol)$/iu,
 ferulic_acid:/^(페룰릭애씨드|페룰산|ferulic acid)$/iu
};

export function getFormulaCombinationResearch(product) {
 if(product?.evidence?.domesticFormulaVerified!==true||product?.evidence?.fullIngredientsVerified!==true||
    !Array.isArray(product.fullIngredients)||!["toner","serum","cream","sunscreen"].includes(product.category??product.slot))return [];
 const names=product.fullIngredients.map(normalize);
 return FORMULA_COMBINATION_RESEARCH.filter(rule=>rule.ingredients.every(key=>names.some(name=>patterns[key].test(name))))
   .map(rule=>({...rule,match:"declared_same_formula_only",concentrationMatch:matchesVerifiedPercent(product,rule)?"same_disclosed_percent_only":"unconfirmed",productEffect:"unconfirmed",eligibilityEffect:"none"}));
}

function matchesVerifiedPercent(product,rule){
 if(!rule.testedPercent||!Array.isArray(product.activeIngredients))return false;
 return Object.entries(rule.testedPercent).every(([key,percent])=>{
  const matches=product.activeIngredients.filter(x=>patterns[key].test(normalize(x?.name)));
  return matches.length===1&&matches[0].concentrationVerified===true&&
    matches[0].unit==="%"&&matches[0].concentration===percent&&/^official_/u.test(matches[0].sourceType??"");
 });
}
// Exact tied eligible tone candidates only; similar disclosed percentages
// are not proof that the full formulation, stability or effects match.
export function getToneCombinationRolePreference(product,context={}){
 if(context.goal!=="tone"||context.comfort!=="comfortable"||context.special!=="none"||
    context.isSensitive!==false||context.experience==="reacted"||context.highIntensity||
    context.pricePreference==="important")return 0;
 return getFormulaCombinationResearch(product).some(x=>x.goal==="tone"&&x.concentrationMatch==="same_disclosed_percent_only")?1:0;
}

// Only use a qualitative complementary-role clue at an otherwise exact fit
// tie for dry-skin cream, never trial effect size or inferred concentration.
export function getCombinationRolePreference(product, context={}, level) {
 if(context.pricePreference==="important")return 0;
 if(getMoisturizerAdjunctResearch(product,context).length)return 1;
 if(product?.category!=="cream"||
   !Number.isFinite(level)||level>4||context.careNeeds?.lightTextureNeed>=7||
   context.observedSkin?.observedOil==="whole"||context.isSensitive!==false||
   context.irritated?.length||context.reactionProductId!=null||
   context.reactionIngredientFamilies?.length||context.careNeeds?.hydrationNeed<5||
   !(context.careNeeds?.hydrationNeed>=5||context.mainConcern==="dehydration"))return 0;
 return getFormulaCombinationResearch(product).some(x=>x.rolePreference===true)?1:0;
}

export function getMoisturizerAdjunctResearch(product,context={}) {
 if(product?.category!=="cream"||product?.evidence?.domesticFormulaVerified!==true||
    product?.evidence?.fullIngredientsVerified!==true||!product?.sensitivitySafe||
    !(product.careProfile?.hydrationSupport>=5)||!(product.careProfile?.barrierSupport>=5)||hasIntensiveActives(getIngredientFamilies(product)))return [];
 const current=context.currentFamilies??[];
 return [current.includes("retinoid")&&ADJUNCT_RESEARCH.retinoid_moisturizer,current.includes("acid")&&ADJUNCT_RESEARCH.exfoliant_moisturizer].filter(Boolean)
  .map(rule=>({...rule,match:"support_role_only",productEffect:"unconfirmed",eligibilityEffect:"none"}));
}

export function getLayerRiskResearch(left=[],right=[]) {
 const a=new Set(left),b=new Set(right);
 const find=id=>LAYER_RISK_RESEARCH.find(rule=>rule.id===id);
 const both=(x,y)=>(a.has(x)&&b.has(y))||(a.has(y)&&b.has(x));
 for(const rule of LAYER_RISK_RESEARCH.filter(x=>x.pair))if(both(...rule.pair))return rule;
 const aIntensive=hasIntensiveActives([...a]),bIntensive=hasIntensiveActives([...b]);
 if(aIntensive&&bIntensive)return find("duplicate_intensive");
 if((aIntensive&&["medicine","unknown"].some(f=>b.has(f)))||(bIntensive&&["medicine","unknown"].some(f=>a.has(f))))return find("unknown_or_medicine");
 if((aIntensive&&b.has("vitaminC"))||(bIntensive&&a.has("vitaminC")))return find("intensive_vitamin_c_unknown");
 for(const f of ["niacinamide","vitaminC"]){
  if(a.has(f)&&b.has(f)&&(a.has("high:"+f)||b.has("high:"+f)))return find("known_high_intensity_overlap");
 }
 return null;
}
