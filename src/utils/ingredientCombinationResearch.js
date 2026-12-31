import { getIngredientFamilies, hasIntensiveActives } from "./ingredientCompatibility";
// Research scope is essential: a tested co-formulation is not an arbitrary
// layered routine. No entry establishes individual efficacy or eligibility.
export const COMBINATION_RESEARCH_VERSION = "combination-research-v4";
const pubmed = id => "https://pubmed.ncbi.nlm.nih.gov/" + id + "/";
const AAD = "https://www.aad.org/public/everyday-care/skin-care-secrets/routine/safely-exfoliate-at-home";
const FDA = "https://www.fda.gov/cosmetics/cosmetic-ingredients/alpha-hydroxy-acids";

export const FORMULA_COMBINATION_RESEARCH = [
 {id:"panthenol_niacinamide_ceramide_np",goal:"barrier",ingredients:["panthenol","niacinamide","ceramide_np"],scope:"same_formula",grade:"small_human_untreated_control",
  sources:[pubmed(27425824)],finding:"판테놀·나이아신아마이드·세라마이드 NP를 포함한 다성분 보습제의 장벽 및 수분 연구가 있어요.",
  limitation:"건강한 성인 23명 전완 SDS 손상 모델·3주·무처치 대조. 1명이 홍반·가려움·구진으로 중단했어요. 개별 성분 기여, 얼굴 효과 및 다른 보습제 대비 우월성은 미확인.",rolePreference:false},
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
 {id:"niacinamide_glycerol",goal:"hydration",ingredients:["niacinamide","glycerol"],scope:"same_formula",grade:"human_body_moisturizer_comparison",
  sources:[pubmed(22206073)],finding:"나이아신아마이드와 글리세린을 포함한 보습제의 건조 및 각질층 장벽 연구가 있어요.",
  limitation:"여성 63명·58명의 두 35일 바디 보습제 연구. 다른 배합 성분도 달라 얼굴용 제품이나 두 성분만의 상승효과는 미확인.",rolePreference:false},
 {id:"panthenol_niacinamide_glycyrrhizate",goal:"barrier",ingredients:["panthenol","niacinamide","dipotassium_glycyrrhizate"],scope:"same_formula",grade:"human_untreated_control",
  sources:[pubmed(42108609)],finding:"판테놀·나이아신아마이드·다이포타슘글리시리제이트 함유 보습제의 수분·장벽 연구가 있어요.",
  limitation:"건조·민감 피부의 28일 다리 연구, 무처치 대조. 기제 대조군이 없어 세 성분의 효과를 분리하지 못해요.",rolePreference:false},
 {id:"ascorbic_madecassoside",goal:"lines",ingredients:["ascorbic_acid","madecassoside"],scope:"same_formula",grade:"small_human_randomized",
  sources:[pubmed(18503551)],finding:"순수 비타민 C와 마데카소사이드 복합 처방의 광노화 피부 연구가 있어요.",
  limitation:"20명 여성·6개월·5% 비타민 C+0.1% 마데카소사이드 처방. 별개 제품이나 비타민 C 유도체·병풀 추출물 전체로 확대할 수 없어요.",rolePreference:false},
 {id:"ceramide_niacinamide_acne_adjunct",goal:"barrier",ingredients:["ceramide","niacinamide"],scope:"same_formula_in_medical_regimen",grade:"human_randomized_drug_context",
  sources:[pubmed(38299457)],finding:"세라마이드·나이아신아마이드 보습제를 여드름 의약품 치료와 병행한 비교 연구가 있어요.",
  limitation:"40명·8주 분할 얼굴 연구, 벤조일퍼옥사이드와 아다팔렌 병행. 수분·TEWL 등 일부 지표는 비교군 간 유의차가 없었어요. 화장품 단독의 치료 효과와 임의 병용은 미확인.",rolePreference:false},
 {id:"alpha_arbutin_kojic",goal:"tone",ingredients:["alpha_arbutin","kojic_acid"],scope:"same_formula",grade:"small_human_comparative_pilot",
  sources:[pubmed(39555866)],finding:"알파알부틴과 코직애씨드 복합 처방의 색소침착 비교 연구가 있어요.",
  limitation:"30명·12주 기미 환자 비교 예비연구. 일부 지표 차이 없음은 동등성 보장이 아니며 연구 농도는 국내 화장품 허용·사용 안전 기준이 아니에요.",rolePreference:false},
 {id:"retinal_bakuchiol_vigna",goal:"lines",ingredients:["retinal","bakuchiol","vigna_aconitifolia_extract"],scope:"same_formula",grade:"preclinical_and_open_label",
  sources:[pubmed(37615835),pubmed(38564402)],finding:"레티날·바쿠치올·비그나 추출물을 포함한 복합 처방의 초기 연구가 있어요.",
  limitation:"전임상 및 다성분 공개형 임상 연구. 개별 기여·독립 시너지·임의 병용 안전성은 확인되지 않았으며 고위험 검토를 유지해요.",rolePreference:false},
 {id:"melatonin_bakuchiol_ascorbyl_tetraisopalmitate",goal:"lines",ingredients:["melatonin","bakuchiol","ascorbyl_tetraisopalmitate"],scope:"same_formula",grade:"observational_multistudy",
  sources:[pubmed(30924254),pubmed(38564402)],finding:"멜라토닌·바쿠치올·아스코빌테트라이소팔미테이트 조합의 다성분 세럼 연구가 있어요.",
  limitation:"특정 제품의 관찰 연구 묶음. 순수 비타민 C나 다른 유도체로 대체하거나 개별 성분 효과를 단정하지 않아요.",rolePreference:false},
 {id:"retinyl_propionate_hexylresorcinol_niacinamide",goal:"lines",ingredients:["retinyl_propionate","hexylresorcinol","niacinamide"],scope:"same_formula",grade:"human_comparative_and_ex_vivo",
  sources:[pubmed(38685700)],finding:"레티닐프로피오네이트·4-헥실레조시놀·나이아신아마이드의 특정 광노화 복합 처방 연구가 있어요.",
  limitation:"16주 시제품 및 트레티노인 비교. 레티놀 등 타 레티노이드로 일반화하거나 의약품 대체를 권하지 않아요.",rolePreference:false},


 {id:"niacinamide_panthenol_tocopheryl_acetate",goal:"tone",ingredients:["niacinamide","panthenol","tocopheryl_acetate"],scope:"same_formula",grade:"human_randomized_double_blind",
  sources:[pubmed(20061726)],finding:"나이아신아마이드·판테놀·토코페릴아세테이트 함유 로션의 피부톤 및 피부결 비교 연구가 있어요.",
  limitation:"인도 여성 246명 무작위 배정, 207명 완료, 10주 연구. 일시적 가벼운 작열감 보고. 토코페롤 자체나 별개 제품으로 확대하지 않으며 개별 성분 상승효과는 미확인.",rolePreference:false},
 {id:"panthenol_niacinamide_pea",goal:"barrier",ingredients:["panthenol","niacinamide","palmitoylethanolamide"],scope:"same_formula",grade:"human_and_in_vitro",
  sources:[pubmed(31309600)],finding:"판테놀·나이아신아마이드·팔미토일에탄올아마이드 함유 제품의 겨울 건조·민감 피부 홍조 연구가 있어요.",
  limitation:"여러 임상 안전성·효능 연구의 총 382명이며 특정 개발 처방의 결과예요. 일반 민감 피부 무자극이나 홍조 질환 치료 효과를 보장하지 않아요.",rolePreference:false},
 {id:"niacinamide_map_hyaluronic_acid",goal:"tone",ingredients:["niacinamide","magnesium_ascorbyl_phosphate","hyaluronic_acid"],scope:"same_formula_in_medical_study",grade:"human_randomized_double_blind",
  sources:[pubmed(39376788)],finding:"나이아신아마이드·마그네슘아스코빌포스페이트·히알루론산 복합 처방의 기미 비교 연구가 있어요.",
  limitation:"50명 여성·60일·10%/5%/5% 특정 처방. 대조 의약품보다 수치상 효능이 낮았고 일부 지표 차이 없음은 동등성이 아니에요. 고함량 나이아신아마이드 사용 우선권, 치료 대체 및 임의 비타민 C 병용 근거로 쓰지 않아요.",rolePreference:false},
];


 // The following records document reviewed leads that must not be converted
 // into general-purpose clinical pair effects or added to ranking.
export const COMBINATION_RESEARCH_GAPS = [
 {id:"retinal_azelaic_anhydrous_concentrate",sources:[pubmed(42572367)],scope:"specific_same_concentrate_mixed_with_moisturizer",checkedAt:"2026-12-31",limitation:"2026-08-09 온라인 공개, DOI 10.1111/ics.70131. 23명 완료(16–49세), 8주 무작위 분할 얼굴 기제 대조. 레티날 0.1%·아젤라익애씨드 10% 무수 농축액을 도포 직전 보습제와 혼합. 기제 대비 피부결 5.6%, 표면 불규칙성 12.7%, 홍반 18.1% 개선 보고; 이상반응은 소수의 경미하고 일시적인 사례. 연구제품 제조사 소속 저자, 성분 단독군 부재, 소표본, 최종 도포 농도·pH·빈도 및 이상반응 건수는 공개 초록에서 미확인. 다른 처방/별개 제품의 병용 안전성, 상승효과 및 국내 화장품 허용 여부를 확정하지 않으며 기존 위험 검토 유지."},
 {id:"niacinamide_beta_arbutin_hydroquinone_safety",sources:[pubmed(42899748)],scope:"specific_medical_adjunct_safety_only",checkedAt:"2026-12-30",limitation:"2026-10-20 온라인 공개. 성인 여성 47명 완료(23/24), 18주 무작위 이중눈가림 위약 대조. 3% 나이아신아마이드·2% 베타알부틴 토너와 4% 하이드로퀴논을 처음 10주 병용. 홍반 지표의 군간 유의차 및 자극 관련 이상반응 보고 없음. 효능·장기 안전성·알파알부틴 전이·임의 의약품 병용은 확인되지 않음. 연구자 소속은 해당 화장품 회사, 초록에 pH/전체 처방 미확인."},
 {id:"multi_active_tone_proprietary_hq_comparison",sources:[pubmed(33022197)],scope:"specific_medical_comparator_complete_formula",checkedAt:"2026-12-30",limitation:"성인 18명 분할 얼굴 무작위 비교, 1개월. EGF·트라넥사믹애씨드·비타민 C·알부틴·나이아신아마이드 등 특정 복합 제품과 4% 하이드로퀴논 비교. 평가자 및 사용자 외관 점수에서 복합 제품 유리; 하이드로퀴논 중증 불내약 중단 1명. 사용 빈도 차이·소표본·특정 완제품·개별 농도와 pH 미확인으로 개별 효능/임의 조합 우월성 또는 의약품 대체 근거가 아님."},
 {id:"niacinamide_panthenol_tocopheryl_acetate_tretinoin_adjunct",sources:[pubmed(17121065)],scope:"separate_products_medical_adjunct",checkedAt:"2026-12-30",limitation:"광노화 여성 10주 무작위 이중눈가림 분할 얼굴, 2주 보습제 사용 후 0.025% 트레티노인 전안면 사용 병행. B3·B5·토코페릴아세테이트 복합 보습제의 초기 내약성 보조 근거이나 초록에서 표본수·성분 농도/pH·정량 부작용 미확인. 화장품 레티노이드나 임의 제품 병용 효과 및 성분 단독 기여로 전이하지 않음."},

 {id:"ceramide_np_multicomponent_ad_trial",sources:[pubmed(42868105)],scope:"specific_medical_adjunct_negative_comparison",limitation:"성인 중등도 아토피 60명 무작위 이중눈가림, 42일; 두 군 모두 항히스타민제·데소나이드 치료. 세라마이드 NP·스쿠알란·시어버터·소듐하이알루로네이트·올리브오일 불검화물·알란토인 복합 보습제와 대조 제형의 군간 변화는 유의하지 않음. 각 군 2등급 이상반응 1건, 모두 회복. 완제품 NP 함량 미공개, 농도/pH·얼굴 제품 전이 및 개별 성분 우월성 불명. 순위 또는 자격 가산 없음."},
 {id:"panthenol_madecassoside_niacinamide_postlaser_cases",sources:["https://doi.org/10.66344/jpad.v33i2.2093"],scope:"post_laser_uncontrolled_case_series",limitation:"레이저 시술 후 3명 사례 보고, 특정 다층 에멀전 처방. 대조군·개별 성분 효과·일상 화장품 병용 효과 입증 없음. 별개 제품 조합 가산 또는 안전 확정 금지."},

 {id:"salicylic_niacinamide_benzoyl",sources:[pubmed(38051857),pubmed(37941097),pubmed(38111320),pubmed(38618759)],scope:"specific_dermocosmetic_or_medical_regimen",limitation:"특정 살리실산+나이아신아마이드 복합 제형, 다성분 크림 또는 의료적 슈퍼몰레큘러 처방에 대한 연구. BPO 임의 병용이나 각질제 중복 제한의 해제 근거가 아님."},
 {id:"panthenol_ceramide_linoleic",sources:[pubmed(33865303)],scope:"childhood_atopic_dermatitis_specific_formula",limitation:"소아 아토피 38명·4주, Defensil 포함 특정 5% 덱스판테놀·세라마이드 크림 비교. 성인 얼굴 화장품의 일반 병용 효과로 전이하지 않음."},
 {id:"panthenol_madecassoside",sources:[pubmed(40613435)],scope:"post_laser_specific_mask",limitation:"레이저 시술 후 60명에게 특정 마스크(마데카소사이드로 설명된 병풀 성분·판테놀·비사보롤)와 생리식염수 비교. 일상 화장품 병용 효과, 병풀 이명 확정 또는 시술 직후 임의 사용 근거가 아님."},
 {id:"acetyl_hexapeptide_palmitoyl_pentapeptide",sources:[pubmed(36909866),pubmed(18492182)],scope:"separate_comparison_or_single_active",limitation:"개별 펩타이드 제품 비교 또는 단일 펩타이드 연구이며 병용 상승효과 입증 아님. 펩타이드 이명·종류를 임의 통합하지 않음."},
 {id:"copper_peptide_vitamin_c",sources:[pubmed(25384620)],scope:"preformulation_only",limitation:"GHK-Cu 제형 안정성 연구는 비타민 C와 별개 제품의 임상적 병용 금기를 입증하지 않음."},
 {id:"pdrn_retinol",sources:[pubmed(42430369)],scope:"product_comparison_not_combination",limitation:"특정 아이크림 비교 연구로 PDRN과 레티놀 병용 또는 주사제 근거 전이를 평가하지 않음."},
 {id:"bakuchiol_retinoid",sources:[pubmed(29947134),pubmed(37915337),pubmed(38564402)],scope:"alternative_or_specific_formulation",limitation:"대체 성분 연구나 특정 복합 제품 연구를 일반 레티노이드 병용 허가 또는 시너지로 해석하지 않음."},
 {id:"niacinamide_peptide_retinyl_propionate",sources:[pubmed(20374604)],scope:"specific_multistep_regimen",limitation:"특정 다단계 루틴의 비교 결과이며 임의의 펩타이드 종류나 제품 조합 효과로 일반화하지 않음."},
 {id:"ha_glycerol_centella",sources:[pubmed(28860834)],scope:"specific_complete_formula",limitation:"히알루론산·글리세린·특정 병풀 줄기세포 추출물 처방 연구이며 일반 병풀추출물이나 두 성분만의 효과를 분리하지 않음."},
 {id:"phenoxyethanol_ethylhexylglycerin",sources:[pubmed(27783695)],scope:"preservation_in_vitro",limitation:"제형의 미생물 보존 연구로 피부 효능이나 환자별 안전성을 입증하지 않음."},
 {id:"urea_lactic_acid",sources:[pubmed(12046488)],scope:"diabetic_foot_not_face",limitation:"당뇨 환자의 발 피부 연구로 얼굴용 각질·보습 제품의 임의 병용 근거가 아님."},
 {id:"azelaic_acid_other_actives",sources:[pubmed(10898830),pubmed(9737831)],scope:"specific_medical_regimen",limitation:"특정 의약품·치료 맥락의 연구로 화장품의 일반 병용 허가, 금기 또는 효능을 확정하지 않음."}
].map(rule=>({...rule,rankEffect:"none",eligibilityEffect:"none"}));

export const ADJUNCT_RESEARCH = {
 retinoid_moisturizer:{id:"retinoid_moisturizer",scope:"separate_products_adjuvant",grade:"human_randomized_drug_context",
  sources:[pubmed(22384983),pubmed(23135655),pubmed(24930436)],
  finding:"레티노이드 사용 중 보습제를 함께 사용한 인체시험에서 내약성이나 사용 지속에 도움이 된 결과가 있어요.",
  limitation:"아다팔렌·트레티노인 의약품 연구예요. 화장품 레티놀 및 임의 보습제의 효과를 직접 검증한 것은 아니에요."},
 exfoliant_moisturizer:{id:"exfoliant_moisturizer",scope:"general_support_guidance",grade:"dermatology_guidance",
  sources:[AAD],finding:"각질 관리 중에는 보습을 통해 피부 부담을 줄이는 기본 관리가 권장돼요.",
  limitation:"개별 제품 조합의 안전성을 보증하지 않으며 자극이 있으면 기존 안전 기준이 먼저예요."},
 acne_therapy_ceramide_niacinamide:{id:"acne_therapy_ceramide_niacinamide",scope:"separate_products_adjuvant",grade:"human_randomized_drug_context",sources:[pubmed(38299457)],finding:"아다팔렌·벤조일퍼옥사이드 치료 중 세라마이드·나이아신아마이드 보습제 비교 연구가 있어요.",limitation:"특정 의약품 병행 40명·8주 연구. 이 제품의 치료 성과나 무자극을 확정하지 않아요."}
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
 ceramide_np:/^(?:세라마이드엔피|세라마이드3|세라마이드 3|ceramide\s+(?:np|3))$/iu,
 tocopheryl_acetate:/^(토코페릴아세테이트|tocopheryl acetate|tocopherol acetate)$/iu,
 palmitoylethanolamide:/^(팔미토일에탄올아마이드|팔미토일에탄올아미드|palmitoylethanolamide|palmidrol)$/iu,
 magnesium_ascorbyl_phosphate:/^(마그네슘아스코빌포스페이트|magnesium ascorbyl phosphate)$/iu,
 hyaluronic_acid:/^(하이알루로닉애씨드|히알루론산|hyaluronic acid)$/iu,
 panthenol:/^(판테놀|덱스판테놀|panthenol|dexpanthenol)$/iu,
 dipotassium_glycyrrhizate:/^(다이포타슘글리시리제이트|디포타슘글리시리제이트|dipotassium glycyrrhizate)$/iu,
 madecassoside:/^(마데카소사이드|madecassoside)$/iu,
 alpha_arbutin:/^(알파-알부틴|알파알부틴|alpha-arbutin|alpha arbutin)$/iu,
 kojic_acid:/^(코직애씨드|코직산|kojic acid)$/iu,
 retinal:/^(레티날|레틴알|retinal|retinaldehyde)$/iu,
 bakuchiol:/^(바쿠치올|bakuchiol)$/iu,
 vigna_aconitifolia_extract:/^(?:비그나아코니티폴리아씨추출물|vigna aconitifolia seed extract|vigna aconitifolia extract)$/iu,
 melatonin:/^(멜라토닌|melatonin)$/iu,
 ascorbyl_tetraisopalmitate:/^(아스코빌테트라이소팔미테이트|아스코빌테트라아이소팔미테이트|ascorbyl tetraisopalmitate)$/iu,
 retinyl_propionate:/^(레티닐프로피오네이트|retinyl propionate)$/iu,
 hexylresorcinol:/^(4-헥실레조시놀|헥실레조시놀|4-hexylresorcinol|hexylresorcinol)$/iu,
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

export function getDeclaredResearchIngredientKeys(ingredients=[]) {
 const names=Array.isArray(ingredients)?ingredients.map(normalize):[];
 return Object.keys(patterns).filter(key=>names.some(name=>patterns[key].test(name)));
}

export function getFormulaCombinationResearch(product) {
 if(product?.evidence?.domesticFormulaVerified!==true||product?.evidence?.fullIngredientsVerified!==true||
    !Array.isArray(product.fullIngredients)||!["toner","serum","cream","sunscreen"].includes(product.category??product.slot))return [];
 const keys=new Set(getDeclaredResearchIngredientKeys(product.fullIngredients));
 return FORMULA_COMBINATION_RESEARCH.filter(rule=>rule.ingredients.every(key=>keys.has(key)))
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
 return [current.includes("retinoid")&&ADJUNCT_RESEARCH.retinoid_moisturizer,current.includes("acid")&&ADJUNCT_RESEARCH.exfoliant_moisturizer,
 current.includes("retinoid")&&current.includes("benzoyl")&&getFormulaCombinationResearch(product).some(x=>x.id==="ceramide_niacinamide_acne_adjunct")&&ADJUNCT_RESEARCH.acne_therapy_ceramide_niacinamide].filter(Boolean)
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
