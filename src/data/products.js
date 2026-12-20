import retailRoutineLookup from "./retailRoutineLookup.json";
import listedFormulaSources from "./listedFormulaSources.json";
import catalogExpansion from "./catalogExpansion.json";
import catalogRecommendationApprovals from "./catalogRecommendationApprovals.json";
import catalogQualificationEvidence from "./catalogQualificationEvidence.json";
import routineLookupExpansion from "./routineLookupExpansion.json";
import routineLookupProducts from "./routineLookupProducts.json";
import qualificationListings from "../utils/qualificationListings";
import verifiedRoutineFormulas from "./verifiedRoutineFormulas.json";
import { qualifyCatalogProducts } from "../utils/catalogQualification";

export const products = [
  {
    "id": 1,
    "name": "라운드랩 독도 토너",
    "aliases": [
      "라운드랩 1025 독도 토너",
      "1025 독도 토너"
    ],
    "brand": "라운드랩",
    "category": "toner",
    "hydrationLevel": 5,
    "texture": "light",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "글리세린",
      "판테놀",
      "알란토인",
      "베타인"
    ],
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "글리세린",
      "펜틸렌글라이콜",
      "프로판다이올",
      "아이리쉬모스추출물",
      "사탕수수추출물",
      "해수",
      "1,2-헥산다이올",
      "프로테아제",
      "베타인",
      "판테놀",
      "에틸헥실글리세린",
      "알란토인",
      "잔탄검",
      "다이소듐이디티에이"
    ],
    "careProfile": {
      "hydrationSupport": 6,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://roundlab.co.kr/product/detail.html?product_no=22"
        },
        {
          "sourceType": "official_domestic_ingredients_image",
          "url": "https://gi.esmplus.com/roundlab/DOKDO/DT200/DT200_3.jpg"
        }
      ],
      "note": "공식몰 SKU 22의 200ml 고시 이미지와 기존 전성분 16개가 일치했습니다. 공식몰 판매 표시는 확인했습니다. 브랜드 인체적용시험 시료와 판매 처방의 동일성은 미확인입니다."
    },
    "skinTypes": [
      "중성",
      "복합성",
      "수부지"
    ],
    "description": "판테놀·알란토인·글리세린을 함유한 가벼운 수분 토너",
    "image": "https://t5c.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/421123228552146-ac365ead-d849-48d2-9b25-cb643d89abc5.jpg",
    "link": "https://link.coupang.com/a/gmQS3K67ci",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 12900,
    "volume": "200ml",
    "shortReason": "가벼운 수분 보충용 토너",
    "caution": [
      "극건성에는 단독으로 부족할 수 있음"
    ],
    "ratingTags": [
      "입문용",
      "가벼운 토너",
      "데일리"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "500원 동전보다 적게",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 1~2회"
    },
    "usage": {
      "when": "세안 후 첫 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 물기를 가볍게 닦아냅니다.",
        "손바닥이나 화장솜에 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "건조한 부위는 한 번 더 레이어링합니다."
      ],
      "caution": [
        "화장솜 사용 시 세게 문지르지 마세요."
      ]
    },
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "베타인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "skin_roughness_immediate",
          "result": {
            "direction": "decrease",
            "before": 55.84,
            "after": 53.06
          },
          "sampleSize": 20,
          "duration": "1회 사용 직후",
          "studyPeriod": "2019-05-02~2019-05-07",
          "institute": "(주)이노덤피부과학연구소",
          "populationScope": "성인 여성",
          "note": "브랜드 상세 이미지의 기기 평가 요약입니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "skin_sebum_immediate",
          "result": {
            "direction": "decrease",
            "before": 76.15,
            "after": 72.75,
            "reportedPercent": 4.46
          },
          "sampleSize": 20,
          "duration": "1회 사용 직후",
          "studyPeriod": "2019-05-02~2019-05-07",
          "institute": "(주)이노덤피부과학연구소",
          "populationScope": "성인 여성",
          "note": "피지량 감소는 일시 평가이며 여드름 치료 근거로 사용하지 않습니다."
        }
      ],
      "note": "브랜드 제공 인체적용시험 요약입니다. 독립 논문 검증 및 현행 처방 동일성은 확인하지 못했습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "현재 국내 공식 200ml 처방에 글리세린·판테놀을 확인했어요. 가벼운 워터 제형은 공식 설명으로 확인했고, 체감 수분감 단계·보습 효과 크기·민감 피부 적합도는 동일 처방 근거 부족으로 신규 추천을 보류해요.",
      "remainingGaps": [
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 2,
    "name": "토리든 다이브인 저분자 히알루론산 세럼",
    "brand": "토리든",
    "category": "serum",
    "hydrationLevel": 6,
    "texture": "light",
    "concerns": [
      "hydration"
    ],
    "ingredients": [
      "글리세린",
      "판테놀",
      "하이알루로닉애씨드",
      "엑토인",
      "세라마이드엔피"
    ],
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "글리세린",
      "다이프로필렌글라이콜",
      "1,2-헥산다이올",
      "판테놀",
      "소듐하이알루로네이트크로스폴리머",
      "하이드롤라이즈드하이알루로닉애씨드(1,000ppm)",
      "소듐하이알루로네이트",
      "소듐아세틸레이티드하이알루로네이트",
      "하이드롤라이즈드소듐하이알루로네이트",
      "알란토인",
      "엑토인",
      "감초추출물",
      "2,3-부탄다이올",
      "트레할로오스",
      "베타인",
      "프로판다이올",
      "쇠비름추출물",
      "버지니아풍년화잎추출물",
      "마데카소사이드",
      "마데카식애씨드",
      "세라마이드엔피",
      "베타-글루칸",
      "말라카이트추출물",
      "콜레스테롤",
      "펜틸렌글라이콜",
      "글리세릴아크릴레이트/아크릴릭애씨드코폴리머",
      "피브이엠/엠에이코폴리머",
      "폴리글리세릴-10라우레이트",
      "잔탄검",
      "트로메타민",
      "카보머",
      "에틸헥실글리세린",
      "황금추출물",
      "모란뿌리추출물"
    ],
    "activeIngredients": [
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "엑토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "disclosedConcentrations": [
      {
        "name": "하이드롤라이즈드하이알루로닉애씨드",
        "concentration": 1000,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 8,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 0,
      "barrierSupport": 3
    },
    "evidence": {
      "evidenceLevel": "formula_verified",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": true,
      "priceVerified": false,
      "lastVerifiedAt": "2026-11-13",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.torriden.com/goods/goods_view.php?goodsNo=2268"
        },
        {
          "sourceType": "official_domestic_full_ingredient_list",
          "url": "https://torriden.jpg1.kr/torriden/product/2.5/DI/serum/99.png"
        }
      ],
      "note": "국내 공식 [NEW] 50ml 상품정보 고시의 현행 처방. 1,000ppm은 하이드롤라이즈드하이알루로닉애씨드 한 종의 표시 함량이며, 구형·해외 시험 결과를 승계하지 않음."
    },
    "catalogAudit": {
      "reviewedAt": "2026-11-13",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "공식 전성분과 제형·보습 역할을 비교한 내부 평가. 개별 효능의 크기나 개선율을 뜻하지 않음.",
      "remainingGaps": [
        "independent_clinical_efficacy",
        "live_stock",
        "retailer_batch_formula_match"
      ]
    },
    "clinicalEvidence": {
      "humanStudyAvailable": null,
      "humanStudyVerified": false,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false
    },
    "skinTypes": [
      "중성",
      "복합성",
      "지성"
    ],
    "description": "무거운 마무리가 부담될 때 비교하는 수분 세럼이에요. 지성이라도 당기는 부위에 수분을 보완할 수 있어요.",
    "shortReason": "가벼운 수분 보충",
    "caution": [
      "처음엔 소량으로 피부 반응을 확인하고, 따가움이나 붉어짐이 생기면 중단해요."
    ],
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "ratingTags": [
      "가벼운 수분 보충"
    ],
    "volume": "50ml",
    "price": null,
    "isAvailable": true,
    "image": "/products/catalog-2.webp",
    "imageSource": {
      "url": "https://godomall-storage.cdn-nhncommerce.com/4d7876b81b0d37f8a7cfa4d402d68be4/goods/2268/image/detail/2268_detail_062.png",
      "sourceType": "official_product_image",
      "checkedAt": "2026-11-13"
    },
    "link": "https://www.torriden.com/goods/goods_view.php?goodsNo=2268",
    "purchaseSource": {
      "provider": "official",
      "label": "공식몰",
      "verification": "official_domestic_product_page",
      "liveStockVerified": false,
      "note": "50ml 옵션과 포장 성분표를 확인해요. 재고는 판매처 기준이에요."
    },
    "usageType": "serum",
    "usage": {
      "when": "세럼 단계",
      "howToUse": [
        "적당량을 피부에 고루 펴 바르고 가볍게 흡수시켜요."
      ]
    },
    "usageAmount": {
      "normal": "제품 안내를 따라 소량부터"
    },
    "aliases": [
      "토리든 다이브인 세럼",
      "토리든 NEW 다이브인 세럼"
    ]
  },
  {
    "id": 3,
    "name": "피지오겔 DMT 데일리 모이스쳐 테라피 페이셜 크림",
    "brand": "피지오겔",
    "category": "cream",
    "hydrationLevel": 3,
    "texture": "rich",
    "concerns": [
      "barrier",
      "hydration"
    ],
    "ingredients": [
      "글리세린",
      "스쿠알란",
      "세라마이드엔피",
      "하이드로제네이티드레시틴"
    ],
    "fullIngredients": [
      "정제수",
      "카프릴릭/카프릭트라이글리세라이드",
      "글리세린",
      "펜틸렌글라이콜",
      "코코넛야자오일",
      "하이드로제네이티드레시틴",
      "시어버터",
      "하이드록시에틸셀룰로오스",
      "스쿠알란",
      "카보머",
      "잔탄검",
      "소듐카보머",
      "세라마이드엔피"
    ],
    "careProfile": {
      "hydrationSupport": 9,
      "lightweightFit": 2,
      "soothingSupport": 0,
      "congestionSupport": 0,
      "barrierSupport": 8
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://physiogel.co.kr/product/detail.html?product_no=24"
        },
        {
          "sourceType": "official_domestic_ingredients_and_claims_image",
          "url": "https://physiogel.co.kr/web/upload/NNEditor/D_product/%5B%ED%94%BC%EC%A7%80%EC%98%A4%EA%B2%94%5DDMT%ED%81%AC%EB%A6%BC%EB%A6%AC%EB%89%B4%EC%96%BC_%EB%82%98%EC%98%81%EC%95%84abm_%EA%B9%80%ED%9D%AC%EC%98%81d_260903_v06.jpg"
        }
      ],
      "note": "국내 공식 24번 판매 상세의 크림 본품 150ml와 전성분 13종을 재확인했다. 30ml 증정 세안제와 분리한다. 글리세린·스쿠알란·세라마이드엔피 함량은 미공개다."
    },
    "skinTypes": [
      "건성"
    ],
    "description": "유분이 적고 당김이 있는 건성 피부의 보습 마무리에 쓰는 크림",
    "image": "https://t2c.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/159640203347477-301e72d8-72b6-4e5d-a684-f802a5852491.jpg",
    "link": "https://link.coupang.com/a/gmRlB3BoY0",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "autumn",
      "winter"
    ],
    "price": 21900,
    "volume": "150ml",
    "shortReason": "공식 상세 기준 생크림 제형의 건성 피부용 보습 크림",
    "caution": [
      "지성 피부에는 무겁게 느껴질 수 있음"
    ],
    "ratingTags": [
      "보습크림",
      "건성용"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "스쿠알란",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "세라마이드엔피",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "하이드로제네이티드레시틴",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "hydration_72h",
          "result": {
            "reportedPercent": 101.56,
            "direction": "increase"
          },
          "sampleSize": 31,
          "duration": "1회 사용 후 72시간 관찰",
          "studyPeriod": "2020-12-01~2020-12-04",
          "institute": "엘리드",
          "populationScope": "23~60세 여성",
          "note": "1시간, 8시간, 72시간 관찰 시험으로 표시된 브랜드 요약입니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "skin_barrier_12d",
          "result": {
            "reportedPercent": 101.36,
            "direction": "increase"
          },
          "sampleSize": 36,
          "duration": "12일",
          "studyPeriod": "2020-09-08~2020-09-22",
          "institute": "LG생활건강 인체시험연구랩",
          "populationScope": "20세 이상 성인",
          "note": "피부 장벽 보습 관련 지표이며 질환 치료 근거로 사용하지 않습니다."
        }
      ],
      "note": "현행 국내 공식 상세의 2020년 인체적용시험 요약이다. 보습과 장벽 지표를 서로 구분한다. 현행 판매 배치와의 동일성, 시험 전체 처방, 대조군, 측정 도구는 미확인이다. 시험 수치로 피부별 체감 수분감·민감 피부 적합을 판단하지 않는다."
    },
    "catalogIdentity": {
      "previousName": "피지오겔 데일리 모이스처 크림",
      "previousVolume": "150ml",
      "reviewedName": "피지오겔 DMT 데일리 모이스쳐 테라피 페이셜 크림",
      "reviewedVolume": "150ml",
      "note": "국내 공식 150ml DMT 페이셜 크림 처방 13개를 기록합니다. 미국 LG Beauty 처방 15개와 섞지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "brand_reported_human_evidence",
        "human_evidence_applicability",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "국내 공식 고시와 생크림 제형, 완제품 피부 보습량 시험 요약을 근거로 당김이 있는 건성 피부용 보습 후보로 유지한다. 기존 3단계는 건성용 내부 분류다. 검증된 체감 수분감 단계와 비교 임상 점수는 미확인이다.",
      "remainingGaps": [
        "same_formula_human_study_match",
        "perceived_hydration_band",
        "same_formula_sensitive_skin_tolerability",
        "same_version_review_sample",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 4,
    "name": "세타필 젠틀 스킨 클렌저",
    "brand": "세타필",
    "category": "cleanser",
    "texture": "mild",
    "concerns": [],
    "ingredients": [
      "글리세린",
      "판테놀",
      "나이아신아마이드"
    ],
    "fullIngredients": [
      "Aqua",
      "Glycerin",
      "Cetearyl Alcohol",
      "Panthenol",
      "Niacinamide",
      "Pantolactone",
      "Xanthan Gum",
      "Sodium Cocoyl Isethionate",
      "Sodium Benzoate",
      "Citric Acid"
    ],
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.cetaphil.co.kr/cleansers/젠틀-스킨-클렌저/KR_302990110227.html"
        }
      ],
      "note": "갈더마코리아 국내 공식 473ml SKU KR_302990110227, FIL.1747.V00 전성분 10개를 재확인했다. 기존 500ml와 구분한다."
    },
    "skinTypes": [],
    "description": "건성 피부용으로 안내하는 크리미한 얼굴 세안제",
    "image": "https://thumbnail1.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/322416961259287-bb522629-38c6-423d-a169-80c4c9669047.jpg",
    "link": "https://www.cetaphil.co.kr/cleansers/젠틀-스킨-클렌저/KR_302990110227.html",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "473ml",
    "shortReason": "거품 없이 마사지한 뒤 미온수로 헹구는 세안제",
    "caution": [
      "메이크업 세정력은 별도 확인 필요"
    ],
    "ratingTags": [
      "크리미 세안제"
    ],
    "usageType": "cleanser",
    "usageAmount": {
      "oily": "손바닥에 1~2cm 정도",
      "normal": "손바닥에 1cm 정도",
      "dry": "소량만 사용"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "마른 피부나 젖은 피부에 적당량을 덜어 부드럽게 마사지합니다.",
        "거품을 억지로 내지 않고 미온수로 헹궈냅니다."
      ],
      "caution": [
        "진한 메이크업은 별도 1차 세안이 필요할 수 있습니다."
      ]
    },
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "나이아신아마이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "2026년 논문은 채취한 각질의 체외 자극 비교다. 국내 1747 계열 공식 전성분과 일치하는 공개 시험 계획은 세안제 단독 사용의 보습과 내약도를 검증하지 않는다."
    },
    "catalogIdentity": {
      "previousName": "세타필 젠틀 스킨 클렌저",
      "previousVolume": "500ml",
      "reviewedName": "세타필 젠틀 스킨 클렌저",
      "reviewedVolume": "473ml",
      "note": "공식 국내 페이지의 473ml, FIL.1747.V00 처방입니다. 거품을 내는 단계가 없는 크리미한 세안제입니다. 기존 500ml 기록과 구분합니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "human_evidence_applicability",
        "basic_usage_guidance"
      ],
      "careProfileNote": "국내 473ml 전성분과 씻어내는 사용법을 확인했다. 이 처방의 세안 후 수분량·당김·민감 피부 적합도는 미확인으로 두고 추천을 보류한다.",
      "remainingGaps": [
        "same_formula_in_use_hydration_and_tolerability",
        "same_version_review_sample",
        "official_purchase_link"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 5,
    "name": "코스알엑스 BHA 블랙헤드 파워 리퀴드",
    "brand": "코스알엑스",
    "category": "serum",
    "hydrationLevel": 8,
    "texture": "light",
    "concerns": [
      "sebum",
      "blackhead"
    ],
    "ingredients": [
      "베타인살리실레이트(BHA)",
      "나이아신아마이드",
      "판테놀",
      "히알루론산"
    ],
    "skinTypes": [
      "지성",
      "수부지"
    ],
    "description": "국내 베타인살리실레이트 0.9% 처방의 각질·피지·블랙헤드 관리 보조 리퀴드",
    "image": "https://thumbnail13.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/e9fb/8effc1bb3005666fa6c031616cf281e7c20366f39bfbaeb2cf70c764ddae.jpg",
    "link": "https://link.coupang.com/a/gmRy1ZCQ2v",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 14900,
    "volume": "100ml",
    "shortReason": "각질·피지와 블랙헤드 관리 목적의 리퀴드로, 민감 피부와 입문자의 기본 세럼에는 우선 추천하지 않음",
    "caution": [
      "국내 공식 베타인살리실레이트 함량은 0.9%로, 글로벌 4% 제품 설명과 구분해야 합니다.",
      "민감 피부는 자극 가능성이 있어 작은 부위에 소량부터 확인하세요.",
      "저자극 표기가 무자극이나 염증성 여드름 치료 효과를 보장하지 않습니다."
    ],
    "ratingTags": [
      "각질관리",
      "피지관리",
      "블랙헤드"
    ],
    "usageType": "exfoliating_serum",
    "usageAmount": {
      "oily": "얇게 1회",
      "normal": "소량만 사용",
      "dry": "국소 부위 위주로 소량"
    },
    "usage": {
      "when": "저녁 / 주 2~3회 이내에서 소량부터 반응 확인",
      "howToUse": [
        "세안 후 토너 또는 에센스 단계에서 소량을 사용합니다.",
        "토너와 함께 사용하면 토너를 충분히 흡수시킨 뒤 고민 부위에 얇게 펴 바릅니다.",
        "피부 반응에 따라 빈도를 조절하고 사용 후 보습제를 바릅니다."
      ],
      "caution": [
        "처음에는 작은 부위에 소량부터 반응을 확인하세요.",
        "상처가 있는 부위는 피하고 붉어짐·부어오름·가려움 등 이상 반응이 있으면 중단하고 상담하세요.",
        "눈가·입가와 자극받은 부위는 피하세요.",
        "다른 각질 제거제·레티놀·고함량 비타민C 제품과 같은 단계에 겹쳐 바르지 않는 편이 좋습니다.",
        "낮에는 자외선 차단제를 사용하세요."
      ]
    },
    "fullIngredients": [
      "흰버드나무껍질수",
      "부틸렌글라이콜",
      "베타인",
      "나이아신아마이드",
      "베타인살리실레이트",
      "1,2-헥산다이올",
      "소듐하이드록사이드",
      "소듐하이알루로네이트",
      "판테놀",
      "잔탄검",
      "에틸헥산다이올"
    ],
    "activeIngredients": [
      {
        "name": "베타인살리실레이트",
        "concentration": 0.9,
        "unit": "%",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_product_page"
      },
      {
        "name": "흰버드나무껍질수",
        "concentration": 65,
        "unit": "%",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_product_page"
      },
      {
        "name": "나이아신아마이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐하이알루로네이트",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 3,
      "lightweightFit": 9,
      "soothingSupport": 2,
      "congestionSupport": 7,
      "barrierSupport": 1
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.cosrx.co.kr/m/product_detail.html?brand_uid=1173596"
        },
        {
          "sourceType": "official_global_formula_comparison",
          "url": "https://www.cosrx.com/products/bha-blackhead-power-liquid"
        },
        {
          "sourceType": "official_global_concentration_comparison",
          "url": "https://www.cosrx.com/blogs/skinsights/all-about-exfoliation"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "official_material_review",
      "humanStudyAvailable": false,
      "brandLowIrritationTestClaimAvailable": true,
      "studies": [],
      "note": "국내 공식 저자극 테스트 완료 표기는 확인했으나 시험 방법·표본·기간·기관·정량 결과와 인체시험 여부를 이번 자료에서 확정하지 못했습니다. 후기·원료 특성·글로벌 처방의 설명을 국내 완제품 임상 결과로 옮기지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 6,
    "name": "이니스프리 그린티 히알루론산 수분 세럼",
    "brand": "이니스프리",
    "category": "serum",
    "hydrationLevel": null,
    "texture": "light",
    "concerns": [
      "hydration"
    ],
    "ingredients": [
      "녹차씨오일",
      "녹차추출물",
      "히알루론산",
      "글리세린",
      "판테놀",
      "스쿠알란"
    ],
    "skinTypes": [
      "중성",
      "복합성"
    ],
    "description": "히알루론산·글리세린·판테놀을 함유한 씻어내지 않는 수분 세럼",
    "image": "https://thumbnail6.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/2025/01/03/14/4/95bab02b-e604-4e03-b452-81e999a0a36b.jpg",
    "link": "https://link.coupang.com/a/gmRDP3XfEG",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 18900,
    "volume": "80ml",
    "shortReason": "수분 공급용 세럼. 당김·유분에 맞는 체감 수분감은 미확인",
    "caution": [
      "리모넨·시트랄과 향을 내는 식물 오일이 있어 향 성분에 민감하면 확인하세요.",
      "저자극·논코메도제닉 시험 표기가 모든 피부의 무자극을 보장하지 않습니다.",
      "외부 열 자극 시험과 사용감 설문을 홍조·여드름 질환 치료 근거로 해석하지 않습니다."
    ],
    "ratingTags": [
      "데일리",
      "수분세럼",
      "복합성"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "적당량을 얇게 / 소량부터",
      "normal": "적당량을 골고루",
      "dry": "적당량 사용 후 건조한 부위만 필요 시 덧바르기"
    },
    "usage": {
      "when": "세안 후 첫 단계 또는 에센스 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 또는 에센스 단계에서 적당량을 덜어냅니다.",
        "얼굴에 부드럽게 펴 바르고 가볍게 흡수시킵니다.",
        "건조한 부위는 피부 반응을 확인하고 소량만 덧바릅니다.",
        "수분이 부족하면 크림으로 마무리합니다."
      ],
      "caution": [
        "처음에는 작은 부위에 소량부터 반응을 확인하세요.",
        "상처가 있는 부위는 피하고 붉어짐·부어오름·가려움 등 이상 반응이 있으면 중단하고 상담하세요."
      ]
    },
    "fullIngredients": [
      "정제수*",
      "프로판다이올*",
      "글리세린*",
      "1,2-헥산다이올*",
      "나이아신아마이드",
      "베타인",
      "사카라이드아이소머레이트",
      "녹차씨오일(2,609 ppm)",
      "자일리톨",
      "세테아릴올리베이트",
      "하이드로제네이티드레시틴",
      "부틸렌글라이콜*",
      "솔비탄올리베이트",
      "락토바실러스발효용해물",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "스쿠알란",
      "판테놀",
      "알란토인",
      "하이드록시에틸아크릴레이트/소듐아크릴로일다이메틸타우레이트코폴리머",
      "트로메타민",
      "트라이에틸시트레이트",
      "에틸헥실글리세린*",
      "캐롭검",
      "다이소듐이디티에이*",
      "리모넨",
      "녹차추출물(366 ppm)*",
      "다이포타슘글리시리제이트",
      "레몬껍질오일",
      "소듐하이알루로네이트(103 ppm)",
      "하이알루로닉애씨드(100 ppm)*",
      "덱스트린",
      "카카오추출물",
      "3-O-에틸아스코빅애씨드",
      "소듐시트레이트",
      "시트릭애씨드",
      "솔비탄아이소스테아레이트",
      "마테잎추출물",
      "글리세릴올리에이트*",
      "시트랄",
      "소두구씨오일",
      "토코페롤*",
      "레시틴*",
      "수크로오스",
      "라우릴글루코사이드*",
      "폴리글리세릴-6라우레이트*",
      "미리스틸글루코사이드*",
      "스피어민트잎오일",
      "시트로넬라오일",
      "갈바눔수지오일",
      "잔탄검*",
      "락틱애씨드",
      "하이드롤라이즈드하이알루로닉애씨드(0.5 ppm)",
      "소듐하이알루로네이트크로스폴리머(0.2 ppm)",
      "소듐아세틸레이티드하이알루로네이트(0.01 ppm)"
    ],
    "activeIngredients": [
      {
        "name": "녹차씨오일",
        "concentration": 2609,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "녹차추출물",
        "concentration": 366,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐하이알루로네이트",
        "concentration": 103,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이알루로닉애씨드",
        "concentration": 100,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이드롤라이즈드하이알루로닉애씨드",
        "concentration": 0.5,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐하이알루로네이트크로스폴리머",
        "concentration": 0.2,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐아세틸레이티드하이알루로네이트",
        "concentration": 0.01,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "나이아신아마이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "스쿠알란",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 8,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 0,
      "barrierSupport": 3
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.innisfree.com/kr/ko/dp/product/106377"
        },
        {
          "sourceType": "official_domestic_product_disclosure",
          "url": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=57041"
        },
        {
          "sourceType": "official_domestic_product_page_and_embedded_product_information",
          "url": "https://www.innisfree.com/kr/ko/dp/product/34116"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://inm-cdn.innisfree.com/publish/pdtDetail/skincare/essence/greentea_seed_hyaluronic_serum_240103/gtshs_img23_250519.png"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://inm-cdn.innisfree.com/publish/pdtDetail/skincare/essence/greentea_seed_hyaluronic_serum_240103/gtshs_img09_250519.png"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://inm-cdn.innisfree.com/publish/pdtDetail/skincare/essence/greentea_seed_hyaluronic_serum_240103/gtshs_img11_250519.png"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://inm-cdn.innisfree.com/publish/pdtDetail/skincare/essence/greentea_seed_hyaluronic_serum_240103/gtshs_img12_250519.png"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://inm-cdn.innisfree.com/publish/pdtDetail/skincare/essence/greentea_seed_hyaluronic_serum_240103/gtshs_img03_250519.png"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://inm-cdn.innisfree.com/publish/pdtDetail/skincare/essence/greentea_seed_hyaluronic_serum_240103/gtshs_img14_250519.png"
        }
      ],
      "note": "이니스프리 공식몰과 아모레몰의 국내 80ml 전성분 54개가 기존 처방 기록과 일치해요. 아모레몰 국내 판매를 확인했어요."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "currentFormulaStudyMatchVerified": false,
      "studies": [
        {
          "sampleSize": 30,
          "studyPeriod": "2022-12-05~2022-12-26",
          "institute": "(주)글로벌의학연구센터",
          "populationScope": "성인 여성",
          "endpoint": "absorption_speed_comparison",
          "duration": null,
          "resultRatio": 1.4,
          "comparator": "GREENTEA+HA 희석액",
          "note": "공식 헤드라인의 물보다 1.4배는 각주에서 GREENTEA+HA 희석액과 세럼의 비교로 설명합니다. 순수 물 대비 일반적 우위로 확대하지 않습니다."
        },
        {
          "sampleSize": 30,
          "studyPeriod": "2022-12-05~2022-12-26",
          "institute": "(주)글로벌의학연구센터",
          "populationScope": "만 20~49세 성인 여성",
          "endpoint": "facial_moisture_and_stratum_corneum_distribution",
          "duration": "after application; timing unspecified",
          "result": "안면 26개 부위 수분량 증가·각질층 15층까지 보습 성분 관찰 표기",
          "note": "각질층 관찰을 진피 침투나 전신 수분 공급으로 해석하지 않습니다."
        },
        {
          "sampleSize": 30,
          "studyPeriod": "2022-12-05~2022-12-26",
          "institute": "(주)글로벌의학연구센터",
          "populationScope": "만 20~49세 성인 여성",
          "endpoint": "temporary_redness_after_heat_irritation",
          "duration": "after heat irritation; timing unspecified",
          "resultPercent": 48,
          "direction": "improvement",
          "resultScope": "second_highest_improvement_participant",
          "note": "상위 두 번째 개선율 시험자의 수치라는 각주를 보존합니다. 30명 평균이나 일상 홍조 질환 개선율로 쓰지 않습니다."
        },
        {
          "sampleSize": 30,
          "studyPeriod": "2022-12-05~2022-12-26",
          "institute": "(주)글로벌의학연구센터",
          "populationScope": "만 20~49세 성인 여성",
          "endpoint": "skin_barrier_damage_improvement",
          "duration": "3 days",
          "outcomes": [
            {
              "timePoint": "after application",
              "resultPercent": 67,
              "direction": "improvement"
            },
            {
              "timePoint": "3 days",
              "resultPercent": 85.4,
              "direction": "improvement"
            }
          ],
          "note": "동일 상세에서 그래프는 85%, 아래 요약은 85.4%로 표시합니다. 더 정밀한 표시를 저장하고 정밀도 차이를 기록합니다. 측정 지표를 TEWL로 추정하지 않습니다."
        },
        {
          "sampleSize": 30,
          "studyPeriod": "2022-12-05~2022-12-26",
          "institute": "(주)글로벌의학연구센터",
          "populationScope": "만 20~49세 성인 여성",
          "endpoint": "moisture_retention",
          "duration": "72 hours",
          "result": "브랜드 72시간 보습 지속 표기"
        },
        {
          "sampleSize": null,
          "studyPeriod": null,
          "endpoint": "sensitive_skin_primary_irritation",
          "duration": null,
          "institute": null,
          "resultScore": 0,
          "result": "브랜드 민감 피부 자극지수 0.00·피부과 테스트 완료 표기",
          "note": "보고서 이미지의 흐린 표본·기간·기관은 확정하지 않았습니다."
        },
        {
          "sampleSize": null,
          "studyPeriod": null,
          "endpoint": "non_comedogenic_and_hypoallergy_test",
          "duration": null,
          "institute": null,
          "result": "브랜드 논코메도제닉·하이포알러지 테스트 완료 표기",
          "note": "모든 피부의 무자극·알레르기 없음·면포 발생 없음 보장은 아닙니다."
        }
      ],
      "note": "브랜드가 공개한 시험 요약입니다. 전체 보고서·대조군·통계와 시험 당시 처방의 현재 처방 동일성은 미확인입니다. 개인의 기대 개선량·질환 치료율·타 제품 대비 효능으로 쓰지 않습니다."
    },
    "consumerEvidence": {
      "sourceType": "brand_reported_self_assessment",
      "studies": [
        {
          "sampleSize": 30,
          "duration": "2 weeks",
          "studyPeriod": "2023-05-04~2023-05-18",
          "institute": "(주)ACORN",
          "populationScope": "만 20~35세 성인 여성",
          "responseThreshold": null,
          "outcomes": [
            {
              "endpoint": "feeling_of_relief_from_inner_dryness",
              "agreementPercent": 100
            }
          ]
        },
        {
          "sampleSize": 31,
          "duration": null,
          "studyPeriod": "2024-05-20~2024-05-31",
          "institute": "(주)글로벌의학연구센터",
          "populationScope": "스스로 민감하다고 느끼고 건조 고민이 있는 평균 20대 여성",
          "responseThreshold": null,
          "outcomes": [
            {
              "endpoint": "makeup_breakdown_feeling",
              "agreementPercent": 90
            },
            {
              "endpoint": "oiliness_feeling",
              "agreementPercent": 100
            },
            {
              "endpoint": "immediate_hydration_feeling",
              "agreementPercent": 100
            },
            {
              "endpoint": "moisture_glow_feeling",
              "agreementPercent": 100
            },
            {
              "endpoint": "texture_feeling",
              "agreementPercent": 100
            }
          ],
          "note": "일시적 사용감 설문. 시험 진행 기간을 개인별 사용 기간으로 추정하지 않습니다."
        }
      ],
      "note": "주관적 응답률은 정량 피부 개선율이 아닙니다. 응답 임계값은 미확인입니다. 판매·재구매 순위, 일반 후기, 메타데이터의 과장된 100% 개선 문구는 임상 근거로 쓰지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "히알루론산 농도는 공식 고시와 일치해요. 과거 시험과 현재 판매 처방의 동일성, 당김·유분에 맞는 체감 수분감이 확인되기 전까지 추천을 보류해요.",
      "remainingGaps": [
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 7,
    "name": "에스트라 아토베리어 365 크림",
    "brand": "에스트라",
    "category": "cream",
    "hydrationLevel": 2,
    "texture": "rich",
    "concerns": [
      "barrier",
      "hydration"
    ],
    "ingredients": [
      "세라마이드엔피",
      "콜레스테롤",
      "스쿠알란",
      "지방산",
      "알란토인",
      "나이아신아마이드"
    ],
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "글리세린",
      "부틸렌글라이콜다이카프릴레이트/다이카프레이트",
      "세틸에틸헥사노에이트",
      "스쿠알란",
      "펜타에리스리틸테트라아이소스테아레이트",
      "다이카프릴릴카보네이트",
      "베헤닐알코올",
      "다이메티콘",
      "하이드록시프로필비스팔미타마이드엠이에이",
      "스테아릭애씨드",
      "베타인",
      "만니톨",
      "C14-22알코올",
      "팔미틱애씨드",
      "하이드록시프로필비스라우라마이드엠이에이",
      "아라키딜알코올",
      "콜레스테롤",
      "폴리아크릴레이트-13",
      "C12-20알킬글루코사이드",
      "알란토인",
      "아라키딜글루코사이드",
      "나이아신아마이드",
      "세라마이드엔피",
      "글리세릴카프릴레이트",
      "에틸헥실글리세린",
      "하이드로제네이티드폴리아이소부텐",
      "카보머",
      "트로메타민",
      "다이메티콘올",
      "폴리글리세릴-10라우레이트",
      "하이드로제네이티드레시틴",
      "에틸헥실팔미테이트",
      "아크릴레이트/암모늄메타크릴레이트코폴리머",
      "솔비탄아이소스테아레이트",
      "실리카",
      "피토스핑고신",
      "스핑고리피드",
      "아라키딕애씨드",
      "토코페롤",
      "올레익애씨드"
    ],
    "careProfile": {
      "hydrationSupport": 9,
      "lightweightFit": 2,
      "soothingSupport": 0,
      "congestionSupport": 0,
      "barrierSupport": 10
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.aestura.com/m/product/view.do?prdSeq=1021"
        },
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=60892"
        }
      ],
      "note": "국내 공식 80ml 현행 전성분 42개를 공식몰과 아모레몰에서 대조했습니다. 리뉴얼 제형의 브랜드 인체시험은 건성 보습·장벽 관리 근거로 사용했습니다."
    },
    "skinTypes": [
      "건성"
    ],
    "description": "세라마이드엔피·콜레스테롤·지방산 계열을 포함한 건성 얼굴 피부용 캡슐 보습 크림",
    "image": "https://thumbnail9.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/8222/2abf1f5fb2c41c432e0355b8df2d92a4c106ab1d17af9826382045b53b02.jpg",
    "link": "https://link.coupang.com/a/gmRG4mejdc",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "autumn",
      "winter"
    ],
    "price": 28900,
    "volume": "80ml",
    "shortReason": "당김이 있는 건성 피부의 보습 장벽 관리용 크림",
    "caution": [
      "지성·수부지에는 답답하게 느껴질 수 있음"
    ],
    "ratingTags": [
      "장벽",
      "민감성",
      "고보습"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "hydration_and_barrier",
          "sampleSize": 32,
          "duration": "1회~4주",
          "studyPeriod": "2023-02-20~2023-03-23",
          "institute": "㈜엘리드",
          "populationScope": "민감·건조 고민 성인 여성",
          "note": "브랜드가 현행 리뉴얼의 수분량과 장벽 지표를 보고했습니다. 대조군과 시험 배치 전체 조성은 공개 자료에서 확인되지 않습니다."
        }
      ],
      "note": "동일 처방의 독립 검증, 개인별 체감 마무리, 효과량과 민감 피부 적합도는 미확인입니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "현행 리뉴얼 크림의 공식 보습 자료에 따라 당김이 있는 건성 피부의 장벽 보습 역할을 유지한다. 진정 가산과 민감 피부 적합 표시는 해제했다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "independent_current_formula_evidence",
        "same_version_review_sample"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 8,
    "name": "닥터지 레드 블레미쉬 수딩 크림",
    "brand": "닥터지",
    "category": "cream",
    "hydrationLevel": 6,
    "texture": "gel",
    "concerns": [
      "soothing"
    ],
    "ingredients": [
      "병풀",
      "판테놀"
    ],
    "ingredientEvidence": {
      "officialProductIdentityVerified": true,
      "secondaryFullIngredientListVerified": true,
      "officialFullIngredientListVerified": false
    },
    "careProfile": {
      "hydrationSupport": 7,
      "lightweightFit": 8,
      "soothingSupport": 5,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": false,
      "fullIngredientsMarket": "not_verified",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "unknown",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_global_product_page",
          "url": "https://www.dr-g.com/collections/shop-all/products/dr-g-red-blemish-clear-soothing-cream"
        }
      ],
      "note": "국내 공식 페이지 접근 오류로 국내 전성분을 확보하지 못했습니다. 글로벌 공식 70ml 자료의 주요 성분·시험만 참고하며 국내 동일 처방으로 확정하지 않습니다. 냉각 시험은 이미지 간 시험기관·연도 표기가 달라 수치를 채택하지 않았습니다."
    },
    "skinTypes": [
      "수부지",
      "복합성",
      "민감성"
    ],
    "description": "병풀 계열 성분을 내세운 수분 크림. 국내 현행 전성분은 추가 확인이 필요합니다.",
    "image": "https://thumbnail3.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/711411626878446-f5a03ad2-1be3-4c58-87f2-3cb245512016.jpg",
    "link": "https://link.coupang.com/a/gmRLMA2WAf",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 18900,
    "volume": "70ml",
    "shortReason": "수분·진정용 크림이며 국내 처방 확인이 필요함",
    "caution": [
      "건성 피부는 겨울에 보습이 부족할 수 있음",
      "민감할 때는 먼저 소량을 시험하고 불편감이 있으면 사용을 중단하세요."
    ],
    "ratingTags": [
      "진정",
      "젤크림",
      "수부지"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "hydration_100h",
          "result": {
            "label": "100h_hydration_test_completed"
          },
          "sampleSize": 21,
          "duration": "100시간",
          "studyPeriod": "2022-01-21~2022-01-25",
          "institute": "KC Skin Clinical Research Center",
          "populationScope": "성인",
          "note": "글로벌 공식 70ml 상세 이미지 근거입니다. 국내 동일 처방으로 확정하지 않습니다."
        }
      ],
      "note": "국내 전성분 미확인 상태라 글로벌 자료를 제한적으로만 보존합니다. 냉각 시험은 이미지별 기관·연도 표기가 달라 수치를 채택하지 않았습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "limited",
      "formulaStatus": "not_verified",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "full_ingredient_list",
        "domestic_formula_match",
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 9,
    "name": "아누아 어성초 77 히알루론산 수분 진정 토너",
    "brand": "아누아",
    "category": "toner",
    "hydrationLevel": 6,
    "texture": "light",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "약모밀꽃/잎/줄기수",
      "판테놀",
      "알란토인",
      "히알루론산"
    ],
    "isAvailable": true,
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://m.anua.kr/product/detail.html?product_no=496"
        }
      ],
      "note": "국내 리뉴얼 어성초 77 히알루론산 토너 처방 30개입니다. 미국 공식 24개 처방의 시험 수치를 국내 처방에 적용하지 않습니다. 2026-12-04 국내 공식몰의 동일 리뉴얼 250ml 고시에서 1,2-헥산다이올 표기를 확인했습니다."
    },
    "skinTypes": [
      "수부지",
      "지성",
      "민감성"
    ],
    "description": "국내 리뉴얼 처방의 어성초·히알루론산 수분 진정 토너",
    "image": "https://t5a.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/13e2/5f4cfc4b08c3682018cbcaf7a4c10a151cbc352c3ae8fbecfbb91184cccd.jpg",
    "link": "https://m.anua.kr/product/detail.html?product_no=496",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 0,
    "volume": "250ml",
    "shortReason": "수분 보충과 진정 지원용 토너",
    "caution": [
      "건성 피부에는 단독 보습감이 부족할 수 있음"
    ],
    "ratingTags": [
      "진정토너",
      "수부지",
      "트러블보조"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "500원 동전보다 적게",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 1~2회"
    },
    "usage": {
      "when": "세안 후 첫 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 물기를 가볍게 닦아냅니다.",
        "손바닥이나 화장솜에 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "건조한 부위는 한 번 더 레이어링합니다."
      ],
      "caution": [
        "화장솜 사용 시 세게 문지르지 마세요."
      ]
    },
    "fullIngredients": [
      "약모밀꽃/잎/줄기수",
      "정제수",
      "1,2-헥산다이올",
      "글리세린",
      "글리세레스-26",
      "베타인",
      "펜틸렌글라이콜",
      "소듐시트레이트",
      "아이소펜틸다이올",
      "에틸헥실글리세린",
      "다이포타슘글리시리제이트",
      "시트릭애씨드",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "트로메타민",
      "판테놀",
      "소듐파이테이트",
      "알란토인",
      "소듐하이알루로네이트",
      "약모밀소포",
      "하이드롤라이즈드소듐하이알루로네이트",
      "징크피씨에이",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "락토바실러스발효물",
      "소듐아세틸레이티드하이알루로네이트",
      "하이드롤라이즈드하이알루로닉애씨드",
      "아이소쿼시트린",
      "쿼세틴",
      "하이알루로닉애씨드",
      "소듐하이알루로네이트크로스폴리머",
      "포타슘하이알루로네이트"
    ],
    "activeIngredients": [
      {
        "name": "약모밀꽃/잎/줄기수",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 6,
      "lightweightFit": 9,
      "soothingSupport": 5,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogIdentity": {
      "previousName": "아누아 어성초 77 토너",
      "previousVolume": "250ml",
      "reviewedName": "아누아 어성초 77 히알루론산 수분 진정 토너",
      "reviewedVolume": "250ml",
      "note": "국내 리뉴얼 어성초 77 히알루론산 토너 처방 30개입니다. 미국 공식 24개 처방의 시험 수치를 국내 처방에 적용하지 않습니다. 2026-12-04 국내 공식몰의 동일 리뉴얼 250ml 고시에서 1,2-헥산다이올 표기를 확인했습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    }
  },
  {
    "id": 10,
    "name": "셀퓨전씨 약산성 패리어 클렌징폼",
    "brand": "셀퓨전씨",
    "category": "cleanser",
    "hydrationLevel": 4,
    "texture": "mild",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "글리세린",
      "레몬밤잎추출물",
      "로즈마리닉애씨드",
      "락토코쿠스발효용해물",
      "석시닉애씨드"
    ],
    "fullIngredients": [
      "정제수",
      "소듐코코일이세티오네이트",
      "글리세린",
      "스테아릴알코올",
      "글리세릴스테아레이트에스이",
      "코코-베타인",
      "소듐메틸코코일타우레이트",
      "레몬밤잎추출물",
      "로즈마리닉애씨드",
      "락토코쿠스발효용해물",
      "석시닉애씨드",
      "포타슘코코일글리시네이트",
      "시트릭애씨드",
      "소듐클로라이드",
      "카프릴릴글라이콜",
      "소듐파이테이트",
      "폴리쿼터늄-67",
      "부틸렌글라이콜",
      "페닐프로판올",
      "레불리닉애씨드",
      "소듐레불리네이트"
    ],
    "careProfile": {
      "hydrationSupport": 4,
      "lightweightFit": 5,
      "soothingSupport": 3,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.cellfusionc.co.kr/product/detail.html?product_no=267"
        }
      ],
      "note": "공식 전성분은 확인했지만 완제품 인체적용시험 본문을 확보하지 못해 B에서 C로 낮췄습니다."
    },
    "skinTypes": [
      "건성",
      "민감성",
      "중성"
    ],
    "description": "세안 후 피부 pH 밸런스를 유지하면서 과도한 당김을 줄이는 데 초점을 둔 약산성 클렌징폼",
    "image": "https://thumbnail10.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/323292401994452-6ee66fe4-f38d-4633-8fea-f164540d3b76.jpg",
    "link": "https://link.coupang.com/a/gmRSF74qaW",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 15900,
    "volume": "165ml",
    "shortReason": "세안 후 당김이 신경 쓰이거나 순한 약산성 세안을 원하는 피부에 고려하기 좋은 클렌징폼",
    "caution": [
      "진한 메이크업은 2차 세안이 필요할 수 있음"
    ],
    "ratingTags": [
      "약산성",
      "민감성",
      "장벽"
    ],
    "usageType": "cleanser",
    "usageAmount": {
      "oily": "손바닥에 1~2cm 정도",
      "normal": "손바닥에 1cm 정도",
      "dry": "소량만 사용"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "손을 먼저 깨끗하게 씻습니다.",
        "손에 물을 묻힌 뒤 제품을 덜어 충분히 거품을 냅니다.",
        "얼굴 전체를 30초 정도 부드럽게 문질러 세안합니다.",
        "미온수로 충분히 헹궈냅니다."
      ],
      "caution": [
        "세안 시간이 너무 길면 피부가 건조해질 수 있습니다."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "전성분·브랜드 설명만 확인했습니다. 시험 상세가 확인되기 전까지 정량 효능 근거로 쓰지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 11,
    "name": "라로슈포제 에빠끌라 듀오+M 트러블 에센스",
    "brand": "라로슈포제",
    "category": "cream",
    "isAvailable": true,
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.larocheposay.co.kr/product/view/4714.do"
        }
      ],
      "note": "국내 듀오+M 40ml 처방입니다. 미국 벤조일퍼옥사이드 제품 및 과거 듀오 처방과 구분합니다. 피지·각질·모공 부피 시험은 브랜드 요약이며 여드름 치료/영구적인 모공 축소 근거가 아닙니다."
    },
    "concerns": [
      "sebum",
      "deadskin",
      "texture"
    ],
    "ingredients": [
      "나이아신아마이드",
      "살리실산",
      "LHA",
      "징크피씨에이"
    ],
    "skinTypes": [
      "지성",
      "수부지"
    ],
    "description": "살리실산·LHA·나이아신아마이드 함유 피지·각질 관리 에센스",
    "image": "https://t1a.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/5569/783106476aeb01e8eaecfff16da76ff56d70504545cb32773d1c8be10acd.jpg",
    "link": "https://www.larocheposay.co.kr/product/view/4714.do",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 0,
    "volume": "40ml",
    "shortReason": "살리실산·LHA·나이아신아마이드를 표시한 트러블 관리용 에센스입니다. 처방 근거와 피부 적합도를 검수 중입니다.",
    "caution": [
      "눈 주위와 상처 부위를 피합니다.",
      "살리실산·LHA가 들어 있으므로 각질 제거제나 레티노이드를 같은 루틴에서 처음 병용할 때는 자극에 주의합니다.",
      "붉어짐·따가움이 지속되면 사용을 중단합니다."
    ],
    "ratingTags": [
      "트러블",
      "유분관리",
      "지성용"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "스킨케어 단계에서 얼굴에 적당량을 얇게 펴 바릅니다."
      ],
      "caution": [
        "눈 주위와 상처 부위를 피합니다.",
        "살리실산·LHA가 들어 있으므로 각질 제거제나 레티노이드를 같은 루틴에서 처음 병용할 때는 자극에 주의합니다.",
        "붉어짐·따가움이 지속되면 사용을 중단합니다."
      ]
    },
    "fullIngredients": [
      "정제수",
      "글리세린",
      "다이메티콘",
      "아이소세틸스테아레이트",
      "나이아신아마이드",
      "아이소프로필라우로일사코시네이트",
      "실리카",
      "암모늄폴리아크릴로일다이메틸타우레이트",
      "쌀전분",
      "석류과피추출물",
      "포타슘세틸포스페이트",
      "솔비탄올리에이트",
      "징크피씨에이",
      "글리세릴스테아레이트에스이",
      "아이소헥사데칸",
      "소듐하이드록사이드",
      "미리스틸미리스테이트",
      "2-올레아미도-1,3-옥타데칸다이올",
      "만노오스",
      "폴록사머338",
      "카프릴로일살리실릭애씨드",
      "카프릴릴글라이콜",
      "비트레오스실라발효물",
      "시트릭애씨드",
      "트라이소듐에틸렌다이아민다이석시네이트",
      "말토덱스트린",
      "잔탄검",
      "펜틸렌글라이콜",
      "폴리솔베이트80",
      "아크릴아마이드/소듐아크릴로일다이메틸타우레이트코폴리머",
      "살리실릭애씨드",
      "피록톤올아민",
      "향료"
    ],
    "activeIngredients": [
      {
        "name": "나이아신아마이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "살리실산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "LHA",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "징크피씨에이",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "sebum_and_flaking_3d",
          "result": {
            "sebumPercent": 43,
            "flakingPercent": 9.9
          },
          "sampleSize": 23,
          "duration": "3일, 1일 2회 사용",
          "studyPeriod": null,
          "institute": null,
          "populationScope": "37~59세 여성",
          "note": "브랜드 상세 이미지 수치입니다. 여드름 치료나 영구적 모공 축소 근거로 사용하지 않습니다."
        },
        {
          "sourceType": "peer_reviewed_randomized_comparative_study",
          "url": "https://doi.org/10.1111/jocd.16052",
          "sampleSize": 150,
          "duration": "56일, 1일 2회",
          "populationScope": "18~40세 경증·중등도 여드름 대상자",
          "endpoint": "IGA, GEA 및 병변 수",
          "note": "개발사 관련 비교 연구. 살리실산·LHA·나이아신아마이드 등을 함유한 DC-Eff와 5% 벤조일퍼옥사이드 겔을 비교했다. 현행 국내 40ml와 전체 처방 및 농도 동일성 미확인."
        }
      ],
      "note": "국내 듀오+M 공식 자료 기준입니다. 미국 BP 제품과 구분합니다."
    },
    "catalogIdentity": {
      "previousName": "라로슈포제 에빠끌라 듀오",
      "previousVolume": "40ml",
      "reviewedName": "라로슈포제 에빠끌라 듀오+M 트러블 에센스",
      "reviewedVolume": "40ml",
      "note": "국내 듀오+M 40ml 처방입니다. 미국 벤조일퍼옥사이드 제품 및 과거 듀오 처방과 구분합니다. 피지·각질·모공 부피 시험은 브랜드 요약이며 여드름 치료/영구적인 모공 축소 근거가 아닙니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "basic_usage_guidance"
      ],
      "careProfileNote": "국내 단품과 전성분을 대조했다. 유사 성분의 크림 인체 논문과 국내 처방 일치, 제품 보습·마무리감 및 병용 자극 근거는 미확인이다.",
      "remainingGaps": [
        "study_domestic_formula_match",
        "hydration_and_finish",
        "combined_exfoliant_tolerance"
      ]
    }
  },
  {
    "id": 12,
    "name": "일리윤 세라마이드 아토 로션 (3세대)",
    "brand": "일리윤",
    "category": "cream",
    "concerns": [
      "barrier",
      "hydration"
    ],
    "ingredients": [
      "글리세린",
      "세라마이드 CPP-40",
      "세라마이드엔피",
      "스쿠알란"
    ],
    "fullIngredients": [
      "정제수",
      "글리세린",
      "프로판다이올",
      "다이메티콘",
      "하이드로제네이티드쌀겨오일",
      "하이드로제네이티드폴리(C6-14올레핀)",
      "세틸에틸헥사노에이트",
      "다이아이소스테아릴말레이트",
      "1,2-헥산다이올",
      "하이드록시에틸아크릴레이트/소듐아크릴로일다이메틸타우레이트코폴리머",
      "C14-22알코올",
      "아라키딜알코올",
      "팔미틱애씨드",
      "글리세릴스테아레이트",
      "스테아릭애씨드",
      "베헤닐알코올",
      "C12-20알킬글루코사이드",
      "글리세릴카프릴레이트",
      "아라키딜글루코사이드",
      "솔비탄아이소스테아레이트",
      "에틸헥실글리세린",
      "부틸렌글라이콜",
      "소듐메타포스페이트",
      "인삼수",
      "황금추출물",
      "세틸-피지하이드록시에틸팔미타마이드(세라마이드 CPP-40 65.5ppm)",
      "만니톨",
      "매실추출물",
      "하이드로제네이티드레시틴",
      "검정콩오일",
      "스쿠알란",
      "마데카소사이드",
      "폴리글리세릴-10펜타스테아레이트",
      "아크릴레이트/암모늄메타크릴레이트코폴리머",
      "세라마이드엔피(4.04ppm)",
      "토코페롤",
      "콜레스테롤",
      "피토스핑고신",
      "실리카",
      "펜틸렌글라이콜",
      "다이포타슘글리시리제이트",
      "아라키딕애씨드",
      "올레익애씨드",
      "카놀라오일",
      "로즈마리잎추출물"
    ],
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "세라마이드 CPP-40",
        "concentration": 65.5,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "세라마이드엔피",
        "concentration": 4.04,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "스쿠알란",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://illiyoon.com/product/detail.html?product_no=263"
        },
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.amoremall.com/kr/ko/product/detail?ITEM_VALUE=111270000080&onlineProdSn=17792"
        }
      ],
      "note": "국내 3세대 세라마이드 아토 로션 350ml 처방입니다. CPP-40 65.5ppm과 세라마이드NP 4.04ppm은 서로 다른 성분의 공개량이며 총 세라마이드 함량으로 합산하지 않습니다."
    },
    "skinTypes": [
      "건성",
      "중성",
      "민감성"
    ],
    "description": "무난하게 오래 쓰기 쉬운 보습 로션",
    "image": "https://thumbnail1.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/76383476284976-beeac87e-878a-434d-9b87-acc1ecbc6961.jpg",
    "link": "https://link.coupang.com/a/gmR43V9dv2",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "autumn",
      "winter",
      "spring"
    ],
    "price": 16900,
    "volume": "350ml",
    "shortReason": "건조한 성인 얼굴에 사용할 수 있는 보습 로션입니다. 피부 상태별 수분감과 마무리감을 검수 중입니다.",
    "caution": [
      "한여름 지성 피부에는 무겁게 느껴질 수 있음"
    ],
    "ratingTags": [
      "가성비",
      "장벽보습",
      "데일리"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogIdentity": {
      "previousName": "일리윤 세라마이드 아토 로션",
      "previousVolume": "350ml",
      "reviewedName": "일리윤 세라마이드 아토 로션 (3세대)",
      "reviewedVolume": "350ml",
      "note": "국내 3세대 세라마이드 아토 로션 350ml 처방입니다. CPP-40 65.5ppm과 세라마이드NP 4.04ppm은 서로 다른 성분의 공개량이며 총 세라마이드 함량으로 합산하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "basic_usage_guidance"
      ],
      "careProfileNote": "3세대 국내 350mL 세라마이드 CPP-40·NP 처방과 성인 얼굴 사용을 확인했다. 피부 상태별 단계와 마무리 근거가 부족하다.",
      "remainingGaps": [
        "matched_domestic_face_hydration",
        "perceived_hydration_and_finish"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 13,
    "name": "코스드바하 나이아신아마이드 10 세럼",
    "brand": "코스드바하",
    "category": "serum",
    "hydrationLevel": 8,
    "texture": "light",
    "concerns": [
      "sebum"
    ],
    "ingredients": [
      "나이아신아마이드",
      "징크PCA",
      "글리세린",
      "히알루론산",
      "판테놀",
      "알란토인"
    ],
    "fullIngredients": [
      "정제수",
      "프로판다이올",
      "나이아신아마이드(10%)",
      "베타인",
      "글리세린",
      "1,2-헥산다이올",
      "징크피씨에이",
      "소듐하이알루로네이트",
      "알로에베라잎추출물",
      "알란토인",
      "다이포타슘글리시리제이트",
      "판테놀",
      "녹차추출물",
      "엘더꽃추출물",
      "여주열매추출물",
      "에델바이스추출물"
    ],
    "activeIngredients": [
      {
        "name": "나이아신아마이드",
        "concentration": 10,
        "unit": "%",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_product_detail"
      },
      {
        "name": "징크피씨에이",
        "concentration": 1,
        "unit": "%",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_product_detail"
      },
      {
        "name": "소듐하이알루로네이트",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_product_detail"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_product_detail"
      }
    ],
    "careProfile": {
      "hydrationSupport": 3,
      "lightweightFit": 8,
      "soothingSupport": 2,
      "congestionSupport": 3,
      "barrierSupport": 1
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.cosdebaha.co.kr/product/n-세럼-30ml/70/"
        },
        {
          "sourceType": "official_domestic_full_ingredient_list",
          "url": "https://ecimg.cafe24img.com/pg2348b91183604049/jainaface/web/upload/NNEditor/20260909/N_02.jpg"
        },
        {
          "sourceType": "official_domestic_concentration_claim",
          "url": "https://ecimg.cafe24img.com/pg2348b91183604049/jainaface/web/upload/NNEditor/20260909/N_01.jpg"
        },
        {
          "sourceType": "official_global_product_page",
          "url": "https://cosdebahaofficial.com/products/niacinamide-serum-30ml"
        },
        {
          "sourceType": "official_brand_usage_guidance",
          "url": "https://www.cosdebaha.com/blogs/news/niacinamide-serum-important-information"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "official_material_review",
      "humanStudyAvailable": false,
      "studies": [],
      "note": "확인한 공식 자료에서 이 완제품의 인체시험 표본·방법·기간·결과를 찾지 못했습니다. 원료 특성에 한정된 효능 설명과 마케팅 그래프는 임상 측정값이 아닙니다. 시험 부재를 확정하는 기록은 아니며 피지·모공 관리 설명을 여드름 치료나 직접적인 막힘 제거 근거로 확대하지 않습니다."
    },
    "skinTypes": [
      "지성",
      "수부지"
    ],
    "description": "나이아신아마이드 10%·징크PCA 1%와 보습 성분을 포함한 유분·피부 톤 관리 보조 세럼",
    "image": "https://thumbnail8.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/f305/1e9c347b53760f6700536ed4988c0bc515792e70d082a0db853506d31283.png",
    "link": "https://link.coupang.com/a/gmR8QVtMya",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 21000,
    "volume": "30ml",
    "shortReason": "번들거림 관리 보조용으로 고려할 수 있는 고함량 세럼으로, 처음에는 1~2방울부터 사용하세요.",
    "caution": [
      "고함량 나이아신아마이드 제품으로 개인에 따라 따가움이나 눈시림이 생길 수 있습니다.",
      "처음에는 작은 부위에 소량으로 반응을 확인하고, 자극이 생기면 사용을 중단하세요.",
      "징크PCA 1%는 징크PCA 원료의 함량이며 순수 아연 1%를 뜻하지 않습니다.",
      "여드름 치료나 모공 막힘 제거 효과가 확인된 제품으로 해석하지 않습니다."
    ],
    "ratingTags": [
      "유분관리",
      "피부톤"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "1~2방울 정도",
      "normal": "1~2방울부터 시작",
      "dry": "1~2방울부터 시작, 건조하면 보습 크림으로 보완"
    },
    "usage": {
      "when": "토너 다음, 크림 전 / 아침 또는 저녁, 피부 반응에 따라 조절",
      "howToUse": [
        "사용 전 작은 부위에 소량을 발라 피부 반응을 확인합니다.",
        "토너 사용 후 세럼 1~2방울을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "흡수 후 보습 크림을 바르고, 낮에는 자외선 차단제로 마무리합니다."
      ],
      "caution": [
        "눈 주위를 피하고, 따가움이나 눈시림 등 자극이 생기면 사용을 중단하세요.",
        "많이 바르면 끈적일 수 있으니 한 번에 사용량을 늘리지 마세요."
      ]
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 14,
    "legacyLookupIds": ["lookup:cosrx:674"],
    "aliases": ["코스알엑스 더 나이아신아마이드 15 세럼"],
    "name": "코스알엑스 나이아신아마이드 15 세럼",
    "brand": "코스알엑스",
    "category": "serum",
    "concerns": [
      "sebum",
      "pores"
    ],
    "ingredients": [
      "나이아신아마이드",
      "징크PCA",
      "아세틸글루코사민",
      "트레할로오스",
      "알란토인"
    ],
    "fullIngredients": [
      "정제수",
      "펜틸렌글라이콜",
      "나이아신아마이드(15%)",
      "부틸렌글라이콜",
      "아세틸글루코사민",
      "1,2-헥산다이올",
      "징크피씨에이",
      "트레할로오스",
      "잔탄검",
      "풀루란",
      "알란토인",
      "에틸헥실글리세린",
      "소듐파이테이트",
      "시트릭애씨드",
      "토코페롤"
    ],
    "activeIngredients": [
      {
        "name": "나이아신아마이드",
        "concentration": 15,
        "unit": "%",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "징크피씨에이",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "아세틸글루코사민",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.cosrx.co.kr/product/%EB%8D%94-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-15-%EC%84%B8%EB%9F%BC-20ml/674/"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://cosrxinc.jpg3.kr/cosrximg/cosrx/product/The-Niacinamide15-Serum/1000_Niacinamide-15-Serum.jpg"
        },
        {
          "sourceType": "official_domestic_consumer_survey",
          "url": "https://cosrxinc.jpg3.kr/cosrximg/cosrx/product/The-Niacinamide15-Serum/1000_Niacinamide-15-Serum_02.gif"
        },
        {
          "sourceType": "official_global_product_page",
          "url": "https://www.cosrx.com/products/the-niacinamide-15-serum-%EB%B2%88%EB%93%A4"
        }
      ],
      "note": "국내 공식 SKU 674의 20ml 단품과 기존 SKU 1177564의 표시 전성분 15개 순서가 일치합니다. 제조사 공개 시험과 현재 판매 제품의 시험 배치 연결은 확인되지 않았습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "studies": [
        {
          "endpoint": "sebum_oil_and_comedone_count_change",
          "sampleSize": null,
          "duration": "4_weeks",
          "studyPeriod": null,
          "institute": null,
          "outcomes": [
            {
              "endpoint": "sebum_amount",
              "resultPercent": 45,
              "direction": "decrease"
            },
            {
              "endpoint": "oil_amount",
              "resultPercent": 48,
              "direction": "decrease"
            },
            {
              "endpoint": "blackhead_count",
              "resultPercent": 42,
              "direction": "decrease"
            },
            {
              "endpoint": "whitehead_count",
              "resultPercent": 50,
              "direction": "decrease"
            }
          ],
          "note": "국내 Test 01에 표시된 정밀도 그대로 저장합니다. 인접 Test 02·03이나 설문의 표본·기간을 이 항목의 정보로 추정하지 않습니다."
        },
        {
          "endpoint": "pigmentation_and_post_blemish_mark_change",
          "sampleSize": 20,
          "duration": "4_weeks",
          "studyPeriod": "2022-09-03/2022-10-04",
          "institute": "(주)더마코스메틱 피부과학연구소",
          "populationScope": "brand_stated_ages_14_to_50",
          "outcomes": [
            {
              "endpoint": "pigmentation",
              "resultPercent": 15,
              "direction": "decrease"
            },
            {
              "endpoint": "post_blemish_marks",
              "resultPercent": 19,
              "direction": "decrease"
            }
          ],
          "photoScope": "top_five_improvement_examples"
        },
        {
          "endpoint": "skin_tone_change",
          "sampleSize": 20,
          "duration": "4_weeks",
          "studyPeriod": "2022-09-03/2022-10-04",
          "institute": "(주)더마코스메틱 피부과학연구소",
          "populationScope": "brand_stated_ages_14_to_50",
          "outcomes": [
            {
              "endpoint": "redness",
              "resultPercent": 24.8,
              "direction": "decrease"
            },
            {
              "endpoint": "yellowness",
              "resultPercent": 11.7,
              "direction": "decrease"
            },
            {
              "endpoint": "brightness",
              "resultPercent": 2.5,
              "direction": "increase"
            }
          ],
          "photoScope": "top_five_improvement_examples"
        },
        {
          "endpoint": "non_comedogenic_test",
          "sampleSize": null,
          "duration": null,
          "result": "brand_reported_tested",
          "sourceMarket": "global_official"
        }
      ],
      "note": "브랜드가 공개한 시험 요약입니다. 전체 보고서·대조군·통계·시험 처방과 현재 처방의 동일성은 미확인입니다. 정량 결과·선별 사진·주관적 설문을 구분하며 변화율을 사용자의 예상 개선량이나 여드름·홍조 질환 치료 효과로 사용하지 않습니다. 논코메도제닉 시험은 모든 피부에서 막힘 없음을 보장하지 않습니다."
    },
    "consumerEvidence": {
      "sourceType": "brand_reported_self_assessment",
      "sampleSize": 20,
      "duration": "approximately_4_weeks",
      "studyPeriod": "2022-09-03/2022-10-04",
      "institute": "(주)더마코스메틱 피부과학연구소",
      "populationScope": "brand_stated_ages_14_to_50",
      "responseThreshold": "at_least_neutral_on_5_point_scale",
      "outcomes": [
        {
          "endpoint": "post_blemish_mark_feeling",
          "agreementPercent": 100
        },
        {
          "endpoint": "sebum_and_blemish_improvement_feeling",
          "agreementPercent": 100
        },
        {
          "endpoint": "oiliness_improvement_feeling",
          "agreementPercent": 100
        }
      ],
      "note": "5점 척도에서 보통 이상을 긍정 답변으로 계산한 브랜드 표기입니다. 보통 응답을 포함하며 100% 치료 성공률이나 100% 개선율이 아닙니다."
    },
    "skinTypes": [
      "지성",
      "복합성"
    ],
    "description": "나이아신아마이드 15%·징크PCA·아세틸글루코사민을 포함한 피지·모공 외관 관리 보조 세럼",
    "image": "https://t1c.coupangcdn.com/thumbnails/remote/492x492ex/image/1025_amir_coupang_oct_80k/145d/4cd6ffbf602d22c4dc267895124106da27d3797ff766b96628e7eae6a85b.jpg",
    "link": "https://link.coupang.com/a/gmSbUPpoQe",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer"
    ],
    "price": 19000,
    "volume": "20ml",
    "shortReason": "나이아신아마이드 15% 표시 세럼입니다. 동일 국내 처방의 수분감과 피지·모공 추천 적합도를 검수 중입니다.",
    "caution": [
      "고함량 제품으로 따가움·붉어짐·가려움 등이 생길 수 있으며, 자극이 생기면 사용을 중단하세요.",
      "처음에는 작은 부위에 소량으로 반응을 확인하고 상처가 있는 부위와 눈 주위를 피하세요.",
      "브랜드 시험의 변화율과 만족도는 개인의 예상 개선량이나 여드름 치료 효과를 뜻하지 않습니다.",
      "징크PCA·아세틸글루코사민·알란토인의 함량은 미공개입니다."
    ],
    "ratingTags": [
      "피지",
      "모공",
      "고함량"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "소량부터 시작해 피부 반응에 따라 조절",
      "normal": "소량부터 시작해 피부 반응에 따라 조절",
      "dry": "소량부터 시작, 건조하면 보습 크림으로 보완"
    },
    "usage": {
      "when": "토너 다음, 크림 전 / 아침 또는 저녁, 피부 반응에 따라 조절",
      "howToUse": [
        "사용 전 작은 부위에 소량을 발라 피부 반응을 확인합니다.",
        "토너 다음 세럼 단계에서 소량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "흡수 후 보습 크림을 바르고, 낮에는 SPF 30 이상의 자외선 차단제로 마무리합니다."
      ],
      "caution": [
        "처음부터 많은 양을 사용하지 말고, 따가움·붉어짐·가려움이 생기면 사용을 중단하세요."
      ]
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "indirect_ingredient_human_evidence",
        "basic_usage_guidance"
      ],
      "careProfileNote": "현행 국내 단품 표시 처방을 확인했습니다. 제조사 공식 상세의 피지·유분 시험 요약은 시험 처방과 비교군이 미확인입니다. 2% 보습제 시험에서 15% 세럼의 보습·유분 적합도를 추정할 수 없어 추천 검수 대기를 유지합니다.",
      "remainingGaps": [
        "matched_finished_formula_evidence",
        "hydration_and_finish",
        "sensitive_skin_and_combination_tolerance",
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 15,
    "name": "라운드랩 자작나무 수분 토너",
    "brand": "라운드랩",
    "category": "toner",
    "hydrationLevel": 4,
    "texture": "light",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "글리세린",
      "히알루론산",
      "판테놀",
      "자작나무수액"
    ],
    "fullIngredients": [
      "정제수",
      "글리세린",
      "프로판다이올",
      "글리세레스-26",
      "펜틸렌글라이콜",
      "자작나무수액(10,000ppm)",
      "1,2-헥산다이올",
      "아이리쉬모스추출물",
      "사탕수수추출물",
      "소듐하이알루로네이트",
      "하이알루로닉애씨드",
      "판테놀",
      "트로메타민",
      "다이포타슘글리시리제이트",
      "글리세릴카프릴레이트",
      "글리세릴카프릴레이트/카프레이트",
      "부틸렌글라이콜",
      "아스코빅애씨드",
      "카보머",
      "잔탄검",
      "다이소듐이디티에이"
    ],
    "activeIngredients": [
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "자작나무수액",
        "concentration": 10000,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 7,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://roundlab.co.kr/product/detail.html?product_no=90"
        },
        {
          "sourceType": "official_domestic_ingredients_image",
          "url": "https://ai.esmplus.com/roundlab/LOCAL/B/LT_B/LT_B_03.jpg"
        }
      ],
      "note": "국내 공식 토너 300ml 처방, 자작나무수액 10000ppm 공개. 저자극 시험 완료 표시는 수분 효능 인체시험 수치와 구분합니다."
    },
    "skinTypes": [
      "건성",
      "중성",
      "수부지"
    ],
    "description": "가볍게 수분을 채우기 좋은 수분 토너",
    "image": "https://t1c.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/6065/a07ee5f8fce3eed3f3125dfa0b554774ada005510abac4474bee9e4e3aa1.png",
    "link": "https://link.coupang.com/a/gmSe2ecyvA",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 23800,
    "volume": "300ml",
    "shortReason": "가볍고 촉촉한 수분 토너라 건성·수부지 입문용으로 무난함",
    "caution": [
      "극건성은 크림과 함께 써야 만족도가 높을 수 있음"
    ],
    "ratingTags": [
      "수분토너",
      "입문용",
      "산뜻함"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "500원 동전보다 적게",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 1~2회"
    },
    "usage": {
      "when": "세안 후 첫 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 물기를 가볍게 닦아냅니다.",
        "손바닥이나 화장솜에 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "건조한 부위는 한 번 더 레이어링합니다."
      ],
      "caution": [
        "화장솜 사용 시 세게 문지르지 마세요."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 18,
    "name": "토리든 다이브인 저분자 히알루론산 수딩 크림",
    "brand": "토리든",
    "category": "cream",
    "hydrationLevel": 7,
    "texture": "gel",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "히알루론산",
      "판테놀",
      "알란토인",
      "글리세린",
      "트레할로오스"
    ],
    "fullIngredients": [
      "Water",
      "Butylene Glycol",
      "Glycerin",
      "1,2-Hexanediol",
      "Hydrogenated Didecene",
      "Allantoin",
      "Trehalose",
      "Hamamelis Virginiana (Witch Hazel) Extract",
      "Panthenol",
      "Hydrolyzed Hyaluronic Acid",
      "Sodium Hyaluronate",
      "Sodium Hyaluronate Crosspolymer",
      "Sodium Acetylated Hyaluronate",
      "Hydrolyzed Sodium Hyaluronate",
      "Glyceryl Acrylate/Acrylic Acid Copolymer",
      "PVM/MA Copolymer",
      "Hydroxyethyl Acrylate/Sodium Acryloyldimethyl Taurate Copolymer",
      "2,3-Butanediol",
      "Cetearyl Alcohol",
      "C14-22 Alcohols",
      "C12-20 Alkyl Glucoside",
      "Pentylene Glycol",
      "Sorbitan Isostearate",
      "Caprylic/Capric Triglyceride",
      "Melia Azadirachta Leaf Extract",
      "Melia Azadirachta Flower Extract",
      "Coccinia Indica Fruit Extract",
      "Solanum Melongena (Eggplant) Fruit Extract",
      "Ocimum Sanctum Leaf Extract",
      "Curcuma Longa (Turmeric) Root Extract",
      "Corallina Officinalis Extract",
      "Salvia Sclarea (Clary) Extract",
      "Lavandula Angustifolia (Lavender) Flower Extract",
      "Hyacinthus Orientalis (Hyacinth) Extract",
      "Chamomilla Recutita (Matricaria) Flower Extract",
      "Centaurea Cyanus Flower Extract",
      "Borago Officinalis Extract",
      "Disodium EDTA",
      "Carbomer",
      "Tromethamine",
      "Xanthan Gum",
      "Glutathione",
      "Malachite Extract",
      "Ethylhexylglycerin"
    ],
    "activeIngredients": [
      {
        "name": "5종 히알루론산 복합체",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_global_product_page"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_global_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_global_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 9,
      "lightweightFit": 9,
      "soothingSupport": 7,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "global_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.torriden.com/goods/goods_view.php?goodsNo=439"
        },
        {
          "sourceType": "official_global_product_page",
          "url": "https://torriden.us/products/dive-in-soothing-cream"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "studies": [
        {
          "endpoint": "repeat_insult_patch_test",
          "sampleSize": 50,
          "duration": "6_weeks",
          "result": "non_irritant"
        },
        {
          "endpoint": "skin_water_content",
          "sampleSize": 20,
          "duration": "4_weeks",
          "resultPercent": 30.85
        },
        {
          "endpoint": "immediate_moisturizing",
          "sampleSize": 20,
          "duration": "immediate",
          "resultPercent": 145.02
        },
        {
          "endpoint": "physical_irritation_soothing",
          "sampleSize": 20,
          "duration": "immediate",
          "resultPercent": 109.77
        }
      ],
      "note": "브랜드 공식 페이지에 공개된 인체적용시험 결과이며 독립 임상 근거와 동일하게 취급하지 않습니다."
    },
    "skinTypes": [
      "중성",
      "수부지",
      "복합성",
      "민감성"
    ],
    "description": "5종 히알루론산과 판테놀·알란토인을 중심으로 수분 공급과 진정을 돕는 가벼운 젤 타입 수딩 크림",
    "image": "https://t3c.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/71993950971424-62de1ae8-f5cc-46ab-bcb2-b13e35cd9c69.jpg",
    "link": "https://link.coupang.com/a/gmSpgkU1yS",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 21000,
    "volume": "100ml",
    "shortReason": "속당김은 있지만 무거운 크림이 부담스러운 중성·복합성·수부지·민감 피부에 가볍게 수분과 진정을 보충하기 좋은 젤 크림",
    "caution": [
      "정확한 핵심 성분 함량은 공식적으로 공개되지 않아 함량 기반 평가는 하지 않습니다.",
      "겨울철 강한 건조 피부에는 단독 보습이 부족할 수 있습니다."
    ],
    "ratingTags": [
      "젤크림",
      "수분",
      "진정",
      "민감"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "global_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "domestic_formula_match",
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 19,
    "name": "라운드랩 자작나무 수분 크림",
    "brand": "라운드랩",
    "category": "cream",
    "hydrationLevel": 4,
    "texture": "mid",
    "concerns": [
      "hydration"
    ],
    "ingredients": [
      "히알루론산",
      "판테놀"
    ],
    "isAvailable": true,
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://roundlab.co.kr/product/detail.html?product_no=94"
        },
        {
          "sourceType": "official_domestic_ingredients_image",
          "url": "https://ai.esmplus.com/roundlab/LOCAL/B/LC_B/LC_B_03.jpg"
        }
      ],
      "note": "국내 공식 80ml 처방입니다. 2020년 브랜드 시험은 보습·피지·개방면포 평가이며 현행 처방과 시험 처방 동일성은 미확인입니다."
    },
    "skinTypes": [
      "건성",
      "중성",
      "수부지"
    ],
    "description": "수분감 중심의 데일리 크림",
    "image": "https://thumbnail11.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/2c17/cd5eabb516815e853338d54cf6f9d2a7b0fc7f987d4789caf1a2b0320346.png",
    "link": "https://link.coupang.com/a/gmSsTbdHk4",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "autumn",
      "winter"
    ],
    "price": 25000,
    "volume": "80ml",
    "shortReason": "수분감은 있으면서 너무 무겁지 않아 데일리 크림으로 쓰기 좋음",
    "caution": [
      "강한 지성 피부에는 다소 촉촉하게 느껴질 수 있음"
    ],
    "ratingTags": [
      "수분크림",
      "데일리",
      "중간보습"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "fullIngredients": [
      "정제수",
      "글리세린",
      "아이소노닐아이소노나노에이트",
      "아이소도데케인",
      "1,2-헥산다이올",
      "펜틸렌글라이콜",
      "폴리데센",
      "자작나무수액(10,000ppm)",
      "호호바에스터",
      "판테놀",
      "글리세릴글루코사이드",
      "아라키딜/베헤닐알코올",
      "아라키딜글루코사이드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "소듐하이알루로네이트",
      "하이알루로닉애씨드",
      "하이드롤라이즈드콜라겐",
      "드럼스틱씨추출물",
      "인도멀구슬나무잎추출물",
      "인도멀구슬나무꽃추출물",
      "아이비고드열매추출물",
      "알로에베라꽃추출물",
      "가지열매추출물",
      "홀리바질잎추출물",
      "참산호말추출물",
      "울금뿌리추출물",
      "아스코빅애씨드",
      "펜타에리스리틸테트라에틸헥사노에이트",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "폴리글리세릴-3메틸글루코오스다이스테아레이트",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "트로메타민",
      "글리세릴아크릴레이트/아크릴릭애씨드코폴리머",
      "에틸헥실글리세린",
      "아가",
      "다이포타슘글리시리제이트",
      "글리세릴카프릴레이트",
      "부틸렌글라이콜",
      "다이소듐이디티에이"
    ],
    "activeIngredients": [
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "자작나무수액",
        "concentration": 10000,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 8,
      "lightweightFit": 8,
      "soothingSupport": 4,
      "congestionSupport": 2,
      "barrierSupport": 2
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "hydration_48h",
          "result": {
            "before": 34.8,
            "immediate": 74.14,
            "after24h": 65.32,
            "after48h": 57.68,
            "reportedPercent": 65.75
          },
          "sampleSize": 22,
          "duration": "48시간",
          "studyPeriod": "2020-03-02~2020-03-07",
          "institute": "(주)이노덤피부과학연구소",
          "populationScope": "성인 여성",
          "note": "브랜드 상세 이미지의 보습 지속 시험입니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "sebum_and_open_comedone_4w",
          "result": {
            "sebumPercent": 23.47,
            "openComedonePercent": 40.55
          },
          "sampleSize": 22,
          "duration": "4주",
          "studyPeriod": "2020-03-02~2020-04-02",
          "institute": "(주)이노덤피부과학연구소",
          "populationScope": "성인 여성",
          "note": "개방면포/피지 지표입니다. 여드름 치료 효능으로 표시하지 않습니다."
        }
      ],
      "note": "브랜드 제공 시험 요약입니다. 2020년 시험 처방과 현행 처방 동일성은 미확인입니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price"
      ]
    }
  },
  {
    "id": 20,
    "name": "브링그린 티트리 시카 수딩 토너",
    "brand": "브링그린",
    "category": "toner",
    "hydrationLevel": 7,
    "texture": "light",
    "concerns": [
      "soothing",
      "sebum"
    ],
    "ingredients": [
      "티트리",
      "병풀",
      "판테놀"
    ],
    "ingredientEvidence": {
      "officiallyVerifiedKeyIngredients": [
        "티트리",
        "시카"
      ],
      "secondaryReportedIngredients": [
        "판테놀",
        "티트리잎오일",
        "베타인살리실레이트"
      ],
      "officialFullIngredientListVerified": false
    },
    "activeIngredients": [
      {
        "name": "티트리 성분",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_product_positioning"
      },
      {
        "name": "베타인살리실레이트",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "secondary_ingredient_database"
      }
    ],
    "careProfile": {
      "hydrationSupport": 5,
      "lightweightFit": 10,
      "soothingSupport": 4,
      "congestionSupport": 1,
      "barrierSupport": 0
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": false,
      "fullIngredientsMarket": "not_verified",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "unknown",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_brand_owner_product_page",
          "url": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000189181"
        }
      ],
      "note": "브랜드 소유사 공식몰에서 250ml 제품 신원은 확인했습니다. 전성분·함량·시험 본문을 확보하지 못해 미확인으로 유지합니다."
    },
    "skinTypes": [
      "수부지",
      "지성",
      "복합성"
    ],
    "description": "유분감이 많은 피부가 가볍게 사용하기 좋은 티트리·시카 중심의 수딩 토너. 전체 성분과 핵심 성분 함량은 공식 텍스트 자료로 완전히 검증되지 않아 민감 피부에는 보수적으로 추천합니다.",
    "image": "https://thumbnail2.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/2a60/b58ba28c8a0e23a5df8f520587c6c04d7195b89fec5bed02b2b98af3fac2.png",
    "link": "https://link.coupang.com/a/gmSu4mfZRY",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 18000,
    "volume": "250ml",
    "shortReason": "번들거림이 많은 지성·수부지 피부가 산뜻한 진정 토너를 원할 때 고려할 수 있지만, 민감 피부에는 우선 추천하지 않습니다.",
    "caution": [
      "공식 페이지에서 현재 전성분과 핵심 성분 함량을 텍스트로 완전히 검증하지 못했습니다.",
      "최신 성분 데이터베이스에는 티트리잎오일과 베타인살리실레이트가 보고되어 민감 피부는 자극 여부를 확인하는 편이 좋습니다.",
      "건성 피부는 보습감이 부족할 수 있습니다."
    ],
    "ratingTags": [
      "진정",
      "지성",
      "산뜻함",
      "민감주의"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "500원 동전보다 적게",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 1~2회"
    },
    "usage": {
      "when": "세안 후 첫 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 물기를 가볍게 닦아냅니다.",
        "손바닥이나 화장솜에 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "건조한 부위는 한 번 더 레이어링합니다."
      ],
      "caution": [
        "화장솜 사용 시 세게 문지르지 마세요."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "limited",
      "formulaStatus": "not_verified",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "full_ingredient_list",
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 21,
    "name": "스킨푸드 캐롯 카로틴 카밍 워터 패드",
    "brand": "스킨푸드",
    "category": "toner",
    "hydrationLevel": 6,
    "texture": "light",
    "concerns": [
      "soothing"
    ],
    "ingredients": [
      "글리세린",
      "당근추출물",
      "당근씨오일",
      "알란토인",
      "베타글루칸"
    ],
    "skinTypes": [
      "수부지",
      "민감성",
      "복합성"
    ],
    "description": "당근추출물·글리세린을 함유한 수분 패드. 향 성분 오일을 포함합니다.",
    "image": "https://thumbnail1.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/6f96/a2b431e1d1ab4ba0577bb569decef02f63de6f76c6642ab6a98a1840b613.jpg",
    "link": "https://link.coupang.com/a/gmSXbSNkL6",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 26000,
    "volume": "60매",
    "shortReason": "패드로 수분 보충과 피부결 정돈",
    "caution": [
      "패드 마찰에 예민하면 자주 문지르지 않는 편이 좋음",
      "민감할 때는 먼저 소량을 시험하고 불편감이 있으면 사용을 중단하세요."
    ],
    "ratingTags": [
      "진정패드",
      "쿨링"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "패드 1장",
      "normal": "패드 1장",
      "dry": "패드 1장"
    },
    "usage": {
      "when": "세안 후 토너 단계",
      "howToUse": [
        "패드 1장을 꺼내 양 볼에 나누어 5~10분 올려둡니다.",
        "남은 내용물을 얼굴 전체에 가볍게 닦아내거나 흡수시킵니다."
      ],
      "caution": [
        "향 성분 오일에 민감하면 먼저 짧게 테스트하세요."
      ]
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.theskinfood.com/shop/shopdetail.html?branduid=677"
        }
      ],
      "note": "공식 60매/250g 처방에 판테놀이 없어 제거했습니다. 당근추출물 ppm, 당근씨오일 ppb, 베타카로틴 ng를 구분합니다. ng 수치는 농도가 아니므로 concentration에 저장하지 않습니다. 여러 향 성분 오일이 있어 민감 기본 후보에서 제외합니다."
    },
    "fullIngredients": [
      "정제수",
      "글리세린",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "C12-14파레스-12",
      "에틸헥실글리세린",
      "소듐시트레이트",
      "당근추출물(735 ppm)",
      "소듐파이테이트",
      "소듐하이알루로네이트",
      "시트릭애씨드",
      "하이드록시에틸셀룰로오스",
      "베타-글루칸",
      "알란토인",
      "사카라이드하이드롤리세이트",
      "말토덱스트린",
      "당근씨오일(10,000 ppb, 베타-카로틴 1.5 ng)",
      "올리브오일",
      "광곽향오일",
      "살비아오일",
      "라반딘오일",
      "불가리스쑥오일",
      "오렌지껍질오일",
      "미역추출물",
      "카프릴릴글라이콜"
    ],
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "당근추출물",
        "concentration": 735,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "당근씨오일",
        "concentration": 10000,
        "unit": "ppb",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "베타글루칸",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 6,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "heat_redness_immediate",
          "result": {
            "reportedPercent": 17.54,
            "direction": "decrease"
          },
          "sampleSize": 21,
          "duration": "1회 사용 직후",
          "studyPeriod": "2025-01-23~2025-02-07",
          "institute": "(주)에이스피부임상연구소",
          "populationScope": "성인",
          "note": "열 자극 후 붉은기 지표입니다. 질환성 홍조 치료 근거로 사용하지 않습니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "physical_irritation",
          "result": {
            "label": "physical_irritation_test_completed"
          },
          "sampleSize": 20,
          "duration": "1회",
          "studyPeriod": "2020-03-25",
          "institute": "OATC",
          "populationScope": "성인",
          "note": "정량 개선율이 아닌 시험 완료 기록입니다."
        }
      ],
      "note": "공식 상세 이미지 근거입니다. 소비자 설문은 효능 수치에서 제외했습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "국내 250g 60매 공식 처방은 일치합니다. 현행 버전의 수분감·자극 적합도 근거를 더 확인합니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "current_formula_product_fit",
        "verified_current_version_use_experience"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 22,
    "name": "넘버즈인 1번 진정 맑게담은 청초토너",
    "brand": "넘버즈인",
    "category": "toner",
    "hydrationLevel": 6,
    "texture": "light",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "글리세린",
      "판테놀",
      "알란토인",
      "병풀",
      "어성초",
      "감초뿌리추출물"
    ],
    "skinTypes": [
      "수부지",
      "지성",
      "민감성"
    ],
    "description": "글리세린·판테놀·알란토인과 식물 추출물의 수분 진정 토너",
    "image": "https://t5c.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/308859245406299-5945ce5a-2f44-4fa4-99e9-96fadccaa13b.jpg",
    "link": "https://link.coupang.com/a/gmSZ7XALds",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 22000,
    "volume": "300ml",
    "shortReason": "보습과 진정 지원용 토너",
    "caution": [
      "건성은 보습 제품을 추가하는 편이 좋음"
    ],
    "ratingTags": [
      "진정토너",
      "데일리",
      "수부지"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "500원 동전보다 적게",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 1~2회"
    },
    "usage": {
      "when": "세안 후 첫 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 물기를 가볍게 닦아냅니다.",
        "손바닥이나 화장솜에 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "건조한 부위는 한 번 더 레이어링합니다."
      ],
      "caution": [
        "화장솜 사용 시 세게 문지르지 마세요."
      ]
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://numbuzin.com/product/1번-진정-맑게담은-청초토너-300ml/24/",
          "retrievalMethod": "official_page_search_index"
        }
      ],
      "note": "국내 공식 검색 색인에 공개된 19개 전성분을 기록합니다. 제품 본문은 동적 렌더링 제한이 있어 재확인이 필요합니다. 진정·보습 태그로 제한합니다."
    },
    "fullIngredients": [
      "정제수",
      "1,2-헥산다이올",
      "다이프로필렌글라이콜",
      "프로판다이올",
      "부틸렌글라이콜",
      "글리세린",
      "감초뿌리추출물",
      "약모밀추출물",
      "카보머",
      "병풀추출물",
      "하이드록시에틸셀룰로오스",
      "알지닌",
      "알란토인",
      "다이소듐이디티에이",
      "하수오전초추출물",
      "베타인",
      "히아신스전초추출물",
      "판테놀",
      "알바수련꽃추출물"
    ],
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "병풀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "어성초",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "감초뿌리추출물",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 6,
      "lightweightFit": 9,
      "soothingSupport": 5,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 23,
    "name": "마녀공장 비피다 바이옴 콤플렉스 앰플",
    "brand": "마녀공장",
    "category": "serum",
    "hydrationLevel": 5,
    "texture": "mid",
    "concerns": [
      "barrier",
      "hydration"
    ],
    "ingredients": [
      "비피다발효용해물",
      "글리세린",
      "나이아신아마이드",
      "스쿠알란",
      "히알루론산"
    ],
    "skinTypes": [
      "중성",
      "건성",
      "수부지"
    ],
    "description": "비피다 발효 원료·글리세린·히알루론산과 스쿠알란을 담은 수분·장벽 보조 앰플",
    "image": "https://thumbnail13.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/2026/04/07/17/5/fb583be9-5bd3-4cb5-aaac-daa1e24238d5.png",
    "link": "https://link.coupang.com/a/gmS2u5vPNc",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "autumn",
      "winter"
    ],
    "price": 28000,
    "volume": "50ml",
    "shortReason": "건조함과 장벽 보조가 필요할 때 고려할 수 있는 앰플로, 브랜드가 수분·장벽 관련 인체시험 요약을 공개함",
    "caution": [
      "발효 원료·나이아신아마이드 등에 대한 반응은 개인차가 있어 처음에는 작은 부위에 소량부터 확인하세요.",
      "저자극·민감 피부 시험 완료 표기가 모든 피부의 무자극을 보장하지 않습니다.",
      "피지·면포나 염증성 트러블 치료용으로 검증된 제품은 아닙니다.",
      "건조함이 남으면 크림을 함께 사용하세요."
    ],
    "ratingTags": [
      "수분",
      "장벽",
      "발효앰플"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "적당량을 얇게 / 소량부터",
      "normal": "적당량을 골고루",
      "dry": "적당량 사용 후 건조한 부위만 필요 시 덧바르기"
    },
    "usage": {
      "when": "토너 다음·크림 전 단계 / 아침·저녁",
      "howToUse": [
        "토너 사용 후 적당량을 덜어냅니다.",
        "피부 결을 따라 골고루 펴 바릅니다.",
        "가볍게 두드려 흡수시킵니다.",
        "건조함과 피부 반응을 확인하고 필요한 부위에만 덧바릅니다."
      ],
      "caution": [
        "처음에는 작은 부위에 소량부터 사용하세요.",
        "상처가 있는 부위에는 사용을 피하세요.",
        "붉어짐·부어오름·가려움 등 이상 반응이 생기면 사용을 중단하고 상담하세요."
      ]
    },
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "비피다발효용해물(30,000ppm)",
      "글리세린",
      "나이아신아마이드",
      "1,2-헥산다이올",
      "펜틸렌글라이콜",
      "스쿠알란",
      "폴리글리세릴-10라우레이트",
      "비피다발효여과물(2,046ppm)",
      "락토바실러스발효용해물",
      "락토코쿠스발효용해물",
      "효모발효여과물",
      "카보머",
      "하이드로제네이티드레시틴",
      "트로메타민",
      "잔탄검",
      "프로판다이올",
      "에틸헥실글리세린",
      "아데노신",
      "덱스트린",
      "카카오씨추출물",
      "소듐하이알루로네이트",
      "소듐파이테이트",
      "락토바실러스/호박열매발효여과물",
      "쿠티박테리움 그라눌로숨발효추출여과물(5ppm)",
      "카페인",
      "에델바이스캘러스배양추출물",
      "꽈리꽃받침추출물",
      "하이드롤라이즈드알진",
      "흑효모발효물",
      "에피갈로카테킨갈레이트",
      "벤질글라이콜",
      "하이드롤라이즈드글라이코사미노글리칸",
      "아시아티코사이드",
      "아시아틱애씨드",
      "마데카식애씨드",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "소듐하이알루로네이트크로스폴리머",
      "하이드롤라이즈드하이알루로닉애씨드",
      "소듐아세틸레이티드하이알루로네이트",
      "하이알루로닉애씨드",
      "카퍼트라이펩타이드-1",
      "하이드롤라이즈드소듐하이알루로네이트",
      "아세틸헥사펩타이드-8",
      "포타슘하이알루로네이트"
    ],
    "activeIngredients": [
      {
        "name": "비피다발효용해물",
        "concentration": 30000,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "비피다발효여과물",
        "concentration": 2046,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "쿠티박테리움 그라눌로숨발효추출여과물",
        "concentration": 5,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "나이아신아마이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "스쿠알란",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐하이알루로네이트",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "아데노신",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 8,
      "lightweightFit": 7,
      "soothingSupport": 5,
      "congestionSupport": 0,
      "barrierSupport": 7
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://manyo.co.kr/goods/goods_view.php?goodsNo=1709"
        },
        {
          "sourceType": "official_domestic_formula_cross_check",
          "url": "https://www.manyo.co.kr/goods/goods_view.php?goodsNo=1000000499"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://img.manyo.co.kr/page/260618_bifida_ampoule/Bifida_Biome_Complex_Ampoule_1000_03.jpg"
        },
        {
          "sourceType": "official_domestic_texture_and_usage",
          "url": "https://img.manyo.co.kr/page/260618_bifida_ampoule/Bifida_Biome_Complex_Ampoule_1000_05.jpg"
        },
        {
          "sourceType": "official_us_product_page",
          "url": "https://manyo.us/products/bifida-biome-complex-ampoule"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "currentFormulaStudyMatchVerified": false,
      "studies": [
        {
          "endpoint": "skin_barrier_and_chemical_irritation_improvement",
          "sampleSize": 21,
          "duration": "3 weeks",
          "studyPeriod": "2020-01-20~2020-03-11",
          "institute": "(주)한국피부과학연구원",
          "populationScope": "20~60세 성인 여성",
          "outcomes": [
            {
              "endpoint": "skin_barrier_improvement",
              "resultPercent": 83.45,
              "direction": "improvement"
            },
            {
              "endpoint": "chemical_irritation_and_soothing_improvement",
              "resultPercent": 21.79,
              "direction": "improvement"
            }
          ],
          "note": "외부 화학적 자극 시험 요약. 측정 지표·계산식은 미확인으로 TEWL 감소율이나 질환 치료율로 해석하지 않습니다."
        },
        {
          "endpoint": "hydration_wrinkles_elasticity_lifting_and_density",
          "sampleSize": 21,
          "duration": "4 weeks",
          "studyPeriod": "2020-11-09~2020-12-08",
          "institute": "(주)KC피부임상연구센터",
          "populationScope": "만 30~60세 성인 여성",
          "outcomes": [
            {
              "endpoint": "skin_moisture_content",
              "resultPercent": 18.551,
              "direction": "improvement"
            },
            {
              "endpoint": "eye_area_wrinkle_appearance",
              "resultPercent": 6.526,
              "direction": "improvement"
            },
            {
              "endpoint": "skin_elasticity",
              "resultPercent": 4.1814,
              "direction": "improvement"
            },
            {
              "endpoint": "facial_lifting",
              "resultPercent": 0.932,
              "direction": "improvement"
            },
            {
              "endpoint": "skin_density",
              "resultPercent": 6.402,
              "direction": "improvement"
            }
          ]
        },
        {
          "endpoint": "primary_skin_irritation_patch_test",
          "sampleSize": 33,
          "duration": "patch removal then 1 hour and 24 hours follow-up",
          "studyPeriod": "2020-02-12~2020-02-14",
          "institute": "(주)KC피부임상연구센터",
          "populationScope": "만 19~59세 성인 여성",
          "result": "브랜드 피부 일차자극 테스트 완료·저자극 표기",
          "note": "패치 부착 시간·정량 자극지수는 미확인입니다."
        },
        {
          "endpoint": "sensitive_skin_primary_irritation_patch_test",
          "sampleSize": 31,
          "duration": "patch removal then 1 hour and 24 hours follow-up",
          "studyPeriod": "2020-02-26~2020-02-28",
          "institute": "(주)KC피부임상연구센터",
          "populationScope": "만 19~59세 성인 여성·민감 피부 시험",
          "result": "브랜드 민감성 피부 사용 적합 테스트 완료 표기",
          "note": "모든 민감 피부의 무자극·알레르기 없음·논코메도제닉을 보장하지 않습니다."
        }
      ],
      "note": "현재 국내 상세가 공개하는 2020년 브랜드 시험 요약입니다. 전체 보고서·대조군·통계·시험 당시 처방과 현재 전성분의 동일성은 미확인입니다. 수치를 타 제품 대비 효능이나 개인의 기대 개선량으로 쓰지 않습니다."
    },
    "consumerEvidence": {
      "sourceType": "brand_reported_self_assessment",
      "studies": [
        {
          "sampleSize": 21,
          "duration": "4 weeks",
          "studyPeriod": "2020-11-09~2020-12-08",
          "institute": "(주)KC피부임상연구센터",
          "populationScope": "만 30~60세 성인 여성",
          "responseThreshold": "score_at_least_3",
          "outcomes": [
            {
              "endpoint": "feeling_of_use",
              "agreementPercent": 100
            },
            {
              "endpoint": "willingness_to_recommend",
              "agreementPercent": 100
            },
            {
              "endpoint": "overall_satisfaction",
              "agreementPercent": 100
            }
          ],
          "note": "3점 이상 응답한 사람의 비율이며 척도 전체와 선택지 문구는 미확인입니다."
        },
        {
          "sampleSize": 100,
          "duration": null,
          "studyPeriod": "2025-03-17~2025-03-24",
          "institute": null,
          "responseThreshold": null,
          "outcomes": [
            {
              "endpoint": "glowpick_evaluation_panel_product_satisfaction",
              "agreementPercent": 100
            }
          ],
          "note": "글로우픽 평가단의 만족도 홍보이며 임상시험이나 독립 효능 검증으로 취급하지 않습니다."
        },
        {
          "sampleSize": null,
          "duration": "3 weeks",
          "studyPeriod": null,
          "institute": "Korea Research Institution of Dermatology",
          "responseThreshold": null,
          "outcomes": [
            {
              "endpoint": "overall_feeling_of_use",
              "agreementPercent": 95.2
            },
            {
              "endpoint": "reported_calming_of_externally_irritated_skin",
              "agreementPercent": 100
            }
          ],
          "note": "미국 공식 페이지 설문 표기. 국내 시험의 표본·기간을 추정해 옮기거나 국내 만족도 수치와 합치지 않습니다."
        }
      ],
      "note": "주관적 응답률은 정량 피부 개선율·치료 성공률이 아닙니다. 판매 후기·AI 리뷰 요약은 시험 근거에서 제외했습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 24,
    "name": "라로슈포제 시카플라스트 밤 B5+",
    "brand": "라로슈포제",
    "category": "cream",
    "concerns": [
      "barrier",
      "soothing"
    ],
    "ingredients": [
      "판테놀"
    ],
    "isAvailable": true,
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.larocheposay.co.kr/product/view/4710.do"
        }
      ],
      "note": "국내 B5+ 100ml 현행 처방과 판테놀 5% 공개량입니다. 과거 B5 처방과 동일하다고 가정하지 않습니다. 물리적 손상 유발 부위/무도포 부위 비교 시험은 일반 질환 치료 결과가 아닙니다."
    },
    "skinTypes": [
      "건성",
      "민감성"
    ],
    "description": "판테놀을 함유한 얼굴용 밤. 국내 100ml의 민감 피부 적합도와 마무리감은 검수 중입니다.",
    "image": "https://thumbnail12.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/44e6/bb8d4273aaea912d8cc3734c4511d8431f1413eda68571903b252baa6352.jpg",
    "link": "https://www.larocheposay.co.kr/product/view/4710.do",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "100ml",
    "shortReason": "판테놀을 함유한 얼굴용 밤. 국내 100ml의 민감 피부 적합도와 마무리감은 검수 중입니다.",
    "caution": [
      "민감 피부나 유분이 많은 피부에서의 마무리감은 확인되지 않았어요."
    ],
    "ratingTags": [
      "판테놀"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 반 개 정도",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "스킨케어 마지막 단계 / 아침·저녁",
      "howToUse": [
        "토너와 세럼 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 얇게 펴 바릅니다.",
        "건조한 부위는 한 번 더 덧바릅니다."
      ],
      "caution": [
        "지성 피부는 처음부터 많은 양을 바르면 답답할 수 있습니다."
      ]
    },
    "fullIngredients": [
      "정제수",
      "하이드로제네이티드폴리아이소부텐",
      "다이메티콘",
      "글리세린",
      "시어버터",
      "판테놀",
      "옥수수전분",
      "프로판다이올",
      "부틸렌글라이콜",
      "세틸피이지/피피지-10/1다이메티콘",
      "트라이하이드록시스테아린",
      "병풀잎추출물",
      "야콘뿌리즙",
      "징크글루코네이트",
      "마데카소사이드",
      "망가니즈글루코네이트",
      "알파-글루칸올리고사카라이드",
      "실리카",
      "알루미늄하이드록사이드",
      "마그네슘설페이트",
      "만노오스",
      "카프릴로일글라이신",
      "카프릴릴글라이콜",
      "비트레오스실라발효물",
      "시트릭애씨드",
      "트라이소듐에틸렌다이아민다이석시네이트",
      "락토바실러스",
      "아세틸레이티드글라이콜스테아레이트",
      "말토덱스트린",
      "폴리글리세릴-4아이소스테아레이트",
      "토코페롤",
      "펜타에리스리틸테트라-다이-t-부틸하이드록시하이드로신나메이트",
      "티타늄디옥사이드"
    ],
    "activeIngredients": [
      {
        "name": "판테놀",
        "concentration": 5,
        "unit": "%",
        "concentrationVerified": true,
        "sourceType": "official_domestic_claims_image"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "hydration_48h",
          "result": {
            "label": "48h_hydration_vs_untreated"
          },
          "sampleSize": 26,
          "duration": "48시간",
          "studyPeriod": null,
          "institute": null,
          "populationScope": "18~65세 여성",
          "note": "무도포 부위 대비 수분 시험으로 표시된 브랜드 요약입니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "barrier_tewl_7d",
          "result": {
            "day1Percent": 55,
            "day7Percent": 95.9,
            "direction": "improve"
          },
          "sampleSize": 23,
          "duration": "7일",
          "studyPeriod": null,
          "institute": null,
          "populationScope": "25~60세 여성",
          "note": "시술 후 장벽 지표 요약입니다. 일반 질환 치료 근거로 확장하지 않습니다."
        }
      ],
      "note": "B5+ 공식 상세 이미지 근거입니다. 물리적 자극 모델과 실사용 운동/야외 자극 상황은 구분합니다."
    },
    "catalogIdentity": {
      "previousName": "라로슈포제 시카플라스트 밤 B5",
      "previousVolume": "100ml",
      "reviewedName": "라로슈포제 시카플라스트 밤 B5+",
      "reviewedVolume": "100ml",
      "note": "국내 B5+ 100ml 현행 처방과 판테놀 5% 공개량입니다. 과거 B5 처방과 동일하다고 가정하지 않습니다. 물리적 손상 유발 부위/무도포 부위 비교 시험은 일반 질환 치료 결과가 아닙니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "basic_usage_guidance"
      ],
      "careProfileNote": "B5+ 국내 처방은 일치한다. 구형 B5 기록은 그대로 유지한다. 비치료 일반 피부와 현행 국내 처방에서 보습 단계·민감 피부 적합성 근거가 부족해 추천을 보류한다.",
      "remainingGaps": [
        "domestic_formula_human_study_match",
        "general_sensitive_skin_tolerance",
        "perceived_hydration_and_finish",
        "purchase_link",
        "price"
      ]
    }
  },
  {
    "id": 25,
    "name": "스킨1004 마다가스카르 센텔라 앰플",
    "brand": "스킨1004",
    "category": "serum",
    "hydrationLevel": 6,
    "texture": "light",
    "concerns": [
      "soothing",
      "hydration"
    ],
    "ingredients": [
      "병풀",
      "글리세린",
      "부틸렌글라이콜"
    ],
    "fullIngredients": [
      "Water",
      "Glycerin",
      "Butylene Glycol",
      "Centella Asiatica Extract",
      "1,2-Hexanediol",
      "Cellulose Gum",
      "Ethylhexylglycerin"
    ],
    "activeIngredients": [
      {
        "name": "병풀추출물",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 5,
      "lightweightFit": 9,
      "soothingSupport": 7,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://skin1004korea.com/product/detail.html?product_no=275"
        },
        {
          "sourceType": "official_domestic_full_ingredient_list",
          "url": "https://skin1004korea.com/web/upload/NNEditor/20260430/copy-1777506000-5.jpg"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://skin1004korea.com/web/upload/NNEditor/20260430/copy-1777505991-3.jpg"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://skin1004korea.com/web/upload/NNEditor/20260430/copy-1777505995-4.jpg"
        },
        {
          "sourceType": "official_global_product_page",
          "url": "https://www.skin1004.com/products/skin1004-madagascar-centella-ampoule"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "studies": [
        {
          "endpoint": "skin_irritation_test",
          "sampleSize": 32,
          "studyPeriod": "2019-01-22/2019-01-25",
          "institute": "대한피부과학연구원",
          "result": "test_completed"
        },
        {
          "endpoint": "non_comedogenic_test",
          "sampleSize": 20,
          "studyPeriod": "2020-04-13/2020-06-05",
          "institute": "한방바이오산업 임상지원센터",
          "result": "brand_reported_suitable_for_acne_prone_skin"
        },
        {
          "endpoint": "sebum_improvement",
          "sampleSize": 20,
          "duration": "2_weeks",
          "resultPercent": 19.3
        }
      ],
      "note": "국내 공식 상세 이미지의 브랜드 공개 시험 요약입니다. 전체 보고서·대조군·통계 정보와 현재 판매 처방의 시험 당시 동일성은 확인하지 못했습니다. 피부자극 시험 완료를 무자극 보장으로, 논코메도제닉·피지 결과를 여드름 치료 효과로 해석하지 않습니다."
    },
    "skinTypes": [
      "수부지",
      "민감성",
      "복합성"
    ],
    "description": "병풀추출물과 글리세린·부틸렌글라이콜을 포함한 가벼운 워터 제형의 수분·진정 보조 앰플",
    "image": "https://t5a.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/image_audit/prod/662b1b6e-a846-4bda-8855-8ff7a366823f_fixing_v2.png",
    "link": "https://link.coupang.com/a/gmTeWUCFqK",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 18900,
    "volume": "100ml",
    "shortReason": "가벼운 수분·진정 보조용으로 고려할 수 있으며, 병풀 함량과 진정 효과의 크기는 확인되지 않았습니다.",
    "caution": [
      "병풀추출물과 개별 유효성분의 함량은 공개되지 않았습니다.",
      "피부자극·논코메도제닉 시험은 모든 사람의 무자극이나 여드름 치료 효과를 보장하지 않습니다.",
      "식물 추출물에 민감한 경우 적은 양부터 반응을 확인하세요.",
      "건성 피부는 단독 사용 시 보습이 부족할 수 있습니다."
    ],
    "ratingTags": [
      "진정",
      "병풀",
      "민감성"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "1~2방울 정도",
      "normal": "2~3방울 정도",
      "dry": "3~4방울 정도"
    },
    "usage": {
      "when": "토너 다음 단계 / 아침·저녁",
      "howToUse": [
        "토너 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "흡수될 때까지 손바닥으로 가볍게 눌러줍니다."
      ],
      "caution": [
        "처음 사용할 때는 적은 양부터 시작하세요."
      ]
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 26,
    "name": "브링그린 티트리 시카 트러블 세럼",
    "brand": "브링그린",
    "category": "serum",
    "hydrationLevel": 7,
    "texture": "light",
    "concerns": [
      "acne",
      "soothing",
      "sebum"
    ],
    "ingredients": [],
    "isAvailable": false,
    "availabilityReason": "current_product_identity_not_verified",
    "evidence": {
      "evidenceLevel": "D",
      "officialProductVerified": false,
      "currentOfficialProductVerified": false,
      "fullIngredientsVerified": false,
      "fullIngredientsMarket": "not_verified",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "unknown",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_brand_lineup_identity_check",
          "url": "https://corp.oliveyoung.com/ko/business/brand/bringgreen"
        }
      ],
      "note": "현행 징크테카 트러블 세럼 25ml은 기존 티트리 시카 트러블 세럼 50ml과 신원이 다릅니다. 대체 처방을 옮기지 않고 기존 ID를 비활성 보존합니다."
    },
    "skinTypes": [
      "지성",
      "수부지"
    ],
    "description": "현재 제품 신원을 확인하지 못해 신규 추천에서 제외한 과거 데이터",
    "image": "https://t1a.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/9390/b4dd4be4e3d66b66878b74e1da43fa4bcfc0e211c144bc981d58f9bf6385.jpg",
    "link": "https://link.coupang.com/a/gmTiOtX9S8",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 21000,
    "volume": "50ml",
    "shortReason": "제품 신원·유통 검수가 필요해 신규 추천에서 제외한 기록입니다.",
    "caution": [
      "티트리에 민감하면 소량부터 시작하는 편이 좋음"
    ],
    "ratingTags": [],
    "usageType": "serum",
    "usageAmount": {
      "oily": "1~2방울 정도",
      "normal": "2~3방울 정도",
      "dry": "3~4방울 정도"
    },
    "usage": {
      "when": "토너 다음 단계 / 아침·저녁",
      "howToUse": [
        "토너 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "흡수될 때까지 손바닥으로 가볍게 눌러줍니다."
      ],
      "caution": [
        "처음 사용할 때는 적은 양부터 시작하세요."
      ]
    },
    "careProfile": {
      "hydrationSupport": 0,
      "lightweightFit": 0,
      "soothingSupport": 0,
      "congestionSupport": 0,
      "barrierSupport": 0
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "activeIngredients": [],
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "historical",
      "formulaStatus": "not_verified",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "current_product_identity",
        "full_ingredient_list",
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    }
  },
  {
    "id": 27,
    "name": "닥터지 약산성 클렌징 젤 폼",
    "brand": "닥터지",
    "category": "cleanser",
    "hydrationLevel": 7,
    "texture": "fresh",
    "concerns": [
      "sebum"
    ],
    "ingredients": [
      "글리세린"
    ],
    "skinTypes": [
      "수부지",
      "지성",
      "복합성"
    ],
    "description": "약산성 젤 폼 세안제. 현행 200ml 전성분 확인이 필요합니다.",
    "image": "https://t5c.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/1748338049250098-c902968d-31a6-43dd-8a2f-1df4889ce41e.jpg",
    "link": "https://link.coupang.com/a/gmTlQAlp3Q",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 15900,
    "volume": "200ml",
    "shortReason": "유분·노폐물 세정용 젤 폼",
    "caution": [
      "극건성 피부는 세안 후 당김이 느껴질 수 있음",
      "민감할 때는 먼저 소량을 시험하고 불편감이 있으면 사용을 중단하세요."
    ],
    "ratingTags": [
      "약산성",
      "지성",
      "젤클렌저"
    ],
    "usageType": "cleanser",
    "usageAmount": {
      "oily": "손바닥에 1~2cm 정도",
      "normal": "손바닥에 1cm 정도",
      "dry": "소량만 사용"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "손을 먼저 깨끗하게 씻습니다.",
        "손에 물을 묻힌 뒤 제품을 덜어 충분히 거품을 냅니다.",
        "얼굴 전체를 30초 정도 부드럽게 문질러 세안합니다.",
        "미온수로 충분히 헹궈냅니다."
      ],
      "caution": [
        "세안 시간이 너무 길면 피부가 건조해질 수 있습니다."
      ]
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": false,
      "fullIngredientsMarket": "not_verified",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "unknown",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.dr-g.co.kr/item/4009"
        }
      ],
      "note": "국내 공식 200ml 제품 신원은 확인했으나 직접 페이지 접근 오류로 현행 전성분을 확보하지 못했습니다. 공식 100ml 페이지 및 해외 유통 처방이 달라 200ml에 복사하지 않습니다. 판테놀 요약은 확인할 수 없어 제거합니다."
    },
    "careProfile": {
      "hydrationSupport": 3,
      "lightweightFit": 9,
      "soothingSupport": 2,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "limited",
      "formulaStatus": "not_verified",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "full_ingredient_list",
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 28,
    "name": "라로슈포제 에빠끌라 퓨리파잉 포밍 젤+M",
    "brand": "라로슈포제",
    "category": "cleanser",
    "texture": "fresh",
    "concerns": [],
    "ingredients": [
      "징크피씨에이"
    ],
    "skinTypes": [],
    "description": "징크PCA를 포함한 거품형 젤 세안제. 향료를 포함합니다.",
    "image": "https://thumbnail10.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/b87f/e7a265f06a3c28bded0932c27e6675b66c428d376fbfacc5ad75f653ae7b.jpg",
    "link": "https://www.larocheposay.co.kr/product/view/4418.do",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer"
    ],
    "price": 0,
    "volume": "200ml",
    "shortReason": "유분·노폐물 세정용 클렌저",
    "caution": [
      "건성·민감 피부는 세정력이 강하게 느껴질 수 있음"
    ],
    "ratingTags": [
      "클렌징젤"
    ],
    "usageType": "cleanser",
    "usageAmount": {
      "oily": "손바닥에 1~2cm 정도",
      "normal": "손바닥에 1cm 정도",
      "dry": "소량만 사용"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "손을 먼저 깨끗하게 씻습니다.",
        "손에 물을 묻힌 뒤 제품을 덜어 충분히 거품을 냅니다.",
        "얼굴을 부드럽게 마사지하듯 세안합니다.",
        "미온수로 충분히 헹궈냅니다."
      ],
      "caution": [
        "세안 시간이 너무 길면 피부가 건조해질 수 있습니다."
      ]
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.larocheposay.co.kr/product/view/4418.do"
        },
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.larocheposay.co.kr/product/view/4693.do"
        }
      ],
      "note": "국내 엘오케이 공식 판매 200ml, 상품 페이지 4418·4693의 전성분 20종과 기존 +M 처방이 일치한다."
    },
    "fullIngredients": [
      "정제수",
      "소듐라우레스설페이트",
      "피이지-8",
      "코코-베타인",
      "헥실렌글라이콜",
      "소듐클로라이드",
      "석류과피추출물",
      "징크피씨에이",
      "피이지-120메틸글루코스디올리에이트",
      "소듐시트레이트",
      "소듐하이드록사이드",
      "카프릴릴글라이콜",
      "시트릭애씨드",
      "트라이소듐에틸렌다이아민다이석시네이트",
      "말토덱스트린",
      "펜틸렌글라이콜",
      "토코페롤",
      "소듐벤조에이트",
      "페녹시에탄올",
      "향료"
    ],
    "activeIngredients": [
      {
        "name": "징크피씨에이",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "호주 공식몰의 42명 4주 자료는 면포·뾰루지 평가 요약이다. 국내 200ml 시험 배치, 대조군과 세안 후 수분량은 미확인이다."
    },
    "catalogIdentity": {
      "previousName": "라로슈포제 에빠끌라 퓨리파잉 포밍 젤",
      "previousVolume": "200ml",
      "reviewedName": "라로슈포제 에빠끌라 퓨리파잉 포밍 젤+M",
      "reviewedVolume": "200ml",
      "note": "국내 퓨리파잉 포밍 젤+M 200ml 처방 20개입니다. 향료가 있으며 세안제의 노폐물·유분 세정과 여드름 치료를 구분합니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "human_evidence_applicability",
        "basic_usage_guidance"
      ],
      "careProfileNote": "유분이 많을 때 비교할 거품형 세안제다. 국내 공식 고시의 징크피씨에이·석류과피추출물 및 향료를 확인했다. 이 국내 200ml의 세안 후 수분량·당김, 피지 생성 변화와 피부별 내약도는 미확인이다.",
      "remainingGaps": [
        "same_formula_postwash_hydration_and_tolerability",
        "same_version_review_sample"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 29,
    "name": "아누아 어성초 80 수분 진정 앰플",
    "brand": "아누아",
    "category": "serum",
    "hydrationLevel": 6,
    "texture": "light",
    "concerns": [
      "soothing",
      "hydration"
    ],
    "ingredients": [
      "어성초",
      "판테놀",
      "히알루론산",
      "글리세린",
      "베타인"
    ],
    "fullIngredients": [
      "Houttuynia Cordata Flower/Leaf/Stem Water",
      "Butylene Glycol",
      "Glycerin",
      "1,2-Hexanediol",
      "Sodium Hyaluronate",
      "Bifida Ferment Lysate",
      "Cocoa Extract",
      "Poria Cocos Extract",
      "Water",
      "Betaine",
      "Panthenol",
      "Hydroxyethylcellulose",
      "Ethylhexylglycerin",
      "Tromethamine",
      "Dextrin",
      "Beta-Glucan",
      "Tocopherol",
      "Carbomer"
    ],
    "activeIngredients": [
      {
        "name": "어성초꽃/잎/줄기수",
        "concentration": 80,
        "unit": "%",
        "concentrationVerified": true,
        "concentrationBasis": "raw_material_fraction",
        "sourceType": "official_us_full_ingredient_list",
        "note": "미국 공식 처방의 어성초 원료 배합비 표기이며 식물 고형분이나 개별 유효성분 농도는 아닙니다. 국내 판매 처방의 같은 함량은 미확인입니다."
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_us_full_ingredient_list"
      },
      {
        "name": "소듐하이알루로네이트",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_us_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 7,
      "lightweightFit": 7,
      "soothingSupport": 7,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "us_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_us_product_page",
          "url": "https://anua.com/products/heartleaf-80-moisture-soothing-ampoule-30ml"
        },
        {
          "sourceType": "official_us_brand_reported_study",
          "url": "https://anua.com/cdn/shop/files/anua-us-ampoule-serum-heartleaf-80-moisture-soothing-ampoule-1261541635.jpg?v=1791442930"
        },
        {
          "sourceType": "official_us_non_comedogenic_claim",
          "url": "https://anua.com/cdn/shop/files/anua-us-ampoule-serum-heartleaf-80-moisture-soothing-ampoule-1261541636.jpg?v=1791442988"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "studies": [
        {
          "endpoint": "dryness_related_redness",
          "sampleSize": 30,
          "duration": "2_weeks",
          "studyPeriod": "2022-02-14/2022-02-28",
          "institute": "Oat Skin Clinical Trials Center",
          "resultPercent": 4.89,
          "populationScope": "redness_due_to_dryness_not_disease_limited_to_external_irritation"
        },
        {
          "endpoint": "dermatological_testing",
          "sampleSize": null,
          "duration": null,
          "result": "brand_reported_tested"
        },
        {
          "endpoint": "non_comedogenic_test",
          "sampleSize": null,
          "duration": null,
          "result": "brand_reported_tested"
        }
      ],
      "note": "미국 공식 페이지의 브랜드 시험 요약입니다. 전체 보고서·대조군·통계 정보 및 시험 처방과 현재 미국·국내 처방의 동일성은 미확인입니다. 건조·외부 자극에 따른 붉어짐 결과를 여드름·홍조 질환 치료나 열감 개선으로 확대하지 않습니다. 피부과 테스트·논코메도제닉 표기만으로 모든 사람의 무자극·막힘 없음을 보장하지 않습니다."
    },
    "skinTypes": [
      "수부지",
      "민감성",
      "복합성"
    ],
    "description": "어성초 원료와 판테놀·히알루론산을 포함한 수분·진정 보조 앰플. 확인 자료는 미국 공식 처방이며 국내 판매 처방과의 동일성은 미확인입니다.",
    "image": "https://thumbnail6.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/f589/4396e31a38e7e5a5256a41ee10f55dd74310913640294560a301788f42b0.png",
    "link": "https://link.coupang.com/a/gmTukNQiVE",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 23000,
    "volume": "30ml",
    "shortReason": "수분·진정 보조용으로 고려할 수 있으며, 어성초 원료 80% 표기는 개별 진정 유효성분의 농도를 뜻하지 않습니다.",
    "caution": [
      "전성분과 어성초 원료 80% 표기는 미국 공식 자료 기준입니다. 국내 구매 제품의 라벨을 확인하세요.",
      "판테놀·히알루론산과 개별 식물 유효성분의 함량은 미공개입니다.",
      "공개된 붉어짐 시험은 건조·외부 자극 조건에 한정되며 여드름·홍조 질환 치료나 열감 개선을 의미하지 않습니다.",
      "식물 원료에 민감하면 적은 양부터 반응을 확인하세요.",
      "극건성은 보습 크림을 함께 사용하는 편이 좋습니다."
    ],
    "ratingTags": [
      "어성초",
      "진정",
      "수분"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "1~2방울 정도",
      "normal": "2~3방울 정도",
      "dry": "3~4방울 정도"
    },
    "usage": {
      "when": "토너 다음 단계 / 아침·저녁",
      "howToUse": [
        "토너 사용 후 적당량을 덜어냅니다.",
        "얼굴 전체에 부드럽게 펴 바릅니다.",
        "흡수될 때까지 손바닥으로 가볍게 눌러줍니다."
      ],
      "caution": [
        "처음 사용할 때는 적은 양부터 시작하세요."
      ]
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "us_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "domestic_formula_match",
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 30,
    "name": "메이크프렘 세이프 미 릴리프 모이스처 클렌징 오일",
    "brand": "메이크프렘",
    "category": "cleansing_oil",
    "texture": "oil",
    "concerns": [],
    "ingredients": [
      "해바라기씨오일",
      "살구씨오일",
      "호호바씨오일"
    ],
    "skinTypes": [],
    "description": "식물성 오일을 포함한 210ml 클렌징 오일. 유향나무오일을 포함합니다.",
    "image": "https://thumbnail7.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/476b/b9d85a96a7855034ccb4440f5da51b433910061bbe5f74092fd4bc444417.jpg",
    "link": "https://www.makeprem.com/goods/goods_view.php?goodsNo=1000000283",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "210ml",
    "shortReason": "메이크업·선크림 세정용 클렌징 오일",
    "caution": [
      "유화 과정을 충분히 하지 않으면 잔여감이 남을 수 있음",
      "민감할 때는 먼저 소량을 시험하고 불편감이 있으면 사용을 중단하세요."
    ],
    "ratingTags": [
      "클렌징오일",
      "선크림세정"
    ],
    "usageType": "cleansing_oil",
    "usageAmount": {
      "oily": "2펌프 정도",
      "normal": "2~3펌프 정도",
      "dry": "3펌프 정도"
    },
    "usage": {
      "when": "저녁 1차 세안",
      "howToUse": [
        "손을 먼저 깨끗하게 씻습니다.",
        "마른 손과 마른 얼굴 상태에서 클렌징 오일을 바릅니다.",
        "선크림과 메이크업을 지울 때 부드럽게 마사지합니다.",
        "손에 물을 조금 묻혀 얼굴에 다시 문질러 하얗게 유화시킵니다.",
        "미온수로 충분히 씻어냅니다.",
        "필요하면 약산성 클렌저로 2차 세안을 합니다."
      ],
      "caution": [
        "젖은 얼굴에 바로 바르면 세정력이 떨어질 수 있습니다.",
        "유화를 충분히 하지 않으면 잔여감이 남을 수 있습니다."
      ]
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.makeprem.com/goods/goods_view.php?goodsNo=1000000283"
        },
        {
          "sourceType": "official_domestic_ingredients_image",
          "url": "https://magnif.godohosting.com/detail_page/safeme/re/safeme_rm_cleansingoil210_05.jpg"
        }
      ],
      "note": "국내 단품 210ml 공식 상세, 더원코스메틱·매그니프 표기와 전성분 14종을 재확인했다. 200ml 과거 기록과 구분한다."
    },
    "fullIngredients": [
      "해바라기씨오일",
      "살구씨오일",
      "카프릴릭/카프릭트라이글리세라이드",
      "아이소프로필미리스테이트",
      "옥틸도데칸올",
      "에톡시다이글라이콜",
      "솔베스-30테트라올리에이트",
      "피마자씨오일",
      "세틸에틸헥사노에이트",
      "호호바씨오일",
      "블랙윌로우나무껍질추출물",
      "유향나무오일",
      "토코페롤",
      "정제수"
    ],
    "activeIngredients": [
      {
        "name": "해바라기씨오일",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "살구씨오일",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "호호바씨오일",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "공식 상세의 성인 20명 단회 사용 시험은 블랙헤드 면적을 평가했다. 국내 현행 210ml 시험 배치, 객관 보습, 세안 후 당김·잔여감 및 장기 효과는 미확인이다."
    },
    "catalogIdentity": {
      "previousName": "메이크프렘 세이프 미 릴리프 모이스처 클렌징 오일",
      "previousVolume": "200ml",
      "reviewedName": "메이크프렘 세이프 미 릴리프 모이스처 클렌징 오일",
      "reviewedVolume": "210ml",
      "note": "공식 210ml 처방 14개로 용량을 정정했습니다. 호호바씨오일은 실제 포함됩니다. 유향나무오일을 포함하므로 민감 기본 후보에서는 보수적으로 제외합니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "human_evidence_applicability",
        "basic_usage_guidance"
      ],
      "careProfileNote": "물로 유화하고 헹구는 1차 세정 오일이다. 현재 210ml의 세안 후 수분감과 피부별 잔여감 근거가 부족하여 기존 수분감 숫자와 자동 추천을 보류한다.",
      "remainingGaps": [
        "same_formula_postwash_hydration_and_tolerability",
        "same_version_review_sample"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 31,
    "name": "비오텀 클렌징 밀크",
    "brand": "비오텀",
    "category": "cleansing_milk",
    "hydrationLevel": 2,
    "texture": "milk",
    "concerns": [
      "hydration"
    ],
    "ingredients": [
      "판테놀",
      "글리세린",
      "해바라기오일"
    ],
    "careProfile": {
      "hydrationSupport": 4,
      "lightweightFit": 3,
      "soothingSupport": 3,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "skinTypes": [
      "건성",
      "민감성"
    ],
    "description": "유청·판테놀·식물성 오일의 크리미한 세안제. 베르가모트 오일을 포함합니다.",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/212x212q90trim/image/vendor_inventory/1c53/78173e47b79fd440d53c88e793d2a23644cc2c733de459f3d9424bbd6af1.jpg",
    "link": "https://link.coupang.com/a/gmTzkTK61s",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "autumn",
      "winter"
    ],
    "price": 26000,
    "volume": "200ml",
    "shortReason": "건조한 피부의 부드러운 세정용 밀크",
    "ratingTags": [
      "건성"
    ],
    "usageType": "cleansing_milk",
    "usageAmount": {
      "oily": "500원 동전 크기 정도",
      "normal": "500원 동전 크기 1~2회",
      "dry": "500원 동전 크기 2회 정도"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "소량을 젖은 손이나 화장솜에 덜어냅니다.",
        "얼굴에 부드럽게 펴 바른 뒤 물로 헹궈냅니다."
      ],
      "caution": [
        "베르가모트 오일에 민감하면 사용 전 테스트하세요."
      ]
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "global_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_global_product_page",
          "url": "https://www.bioturm.de/reinigungsmilch"
        }
      ],
      "note": "브랜드 독일 공식 200ml/EAN4260026691361 처방입니다. 유청과 베르가모트 과피 오일을 포함합니다. 국내 수입 처방과 동일성은 미확인입니다."
    },
    "fullIngredients": [
      "Aqua",
      "Helianthus Annuus Hybrid Oil*",
      "Whey*",
      "Glycerin",
      "Pentylene Glycol**",
      "C14-22 Alcohols",
      "Cetearyl Alcohol",
      "Glyceryl Stearate",
      "Coco-Glucoside",
      "Panthenol",
      "C12-20 Alkyl Glucoside",
      "Xanthan Gum",
      "Polyglyceryl-6 Palmitate/Succinate",
      "Tocopherol",
      "Helianthus Annuus Seed Oil",
      "Oryzanol",
      "Lactic Acid",
      "Vanilla Planifolia Fruit Extract",
      "Citrus Aurantium Bergamia Fruit Oil"
    ],
    "activeIngredients": [
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "해바라기오일",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "caution": [
      "민감할 때는 먼저 소량을 시험하고 불편감이 있으면 사용을 중단하세요."
    ],
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "global_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 32,
    "name": "아벤느 익스트림 톨러런스 클렌징 로션",
    "brand": "아벤느",
    "category": "cleansing_milk",
    "hydrationLevel": 1,
    "texture": "milk",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "스쿠알란",
      "글리세린"
    ],
    "fullIngredients": [
      "WATER (AVÈNE THERMAL SPRING WATER)",
      "SQUALANE",
      "CAPRYLIC / CAPRIC TRIGLYCERIDE",
      "GLYCERIN",
      "BEHENYL ALCOHOL",
      "SODIUM ACRYLATES/C10-30-ALKYL ACRYLATE CROSSPOLYMER",
      "CARBOMER"
    ],
    "isAvailable": false,
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": false,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "global_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_discontinued_product_page",
          "url": "https://www.aveneusa.com/concerns/tolerance-extreme-cleansing-lotion?bvstate=pg%3A2%2Fct%3Ar&yoReviewsPage=1"
        }
      ],
      "note": "미국 브랜드 공식 페이지에서 정확한 Tolérance Extrême Cleansing Lotion 단종 안내와 과거 7개 전성분을 확인했습니다. 후속 Tolerance Extremely Gentle Cleanser 처방으로 바꾸지 않습니다. 국내 잔여 재고/현행 유통은 미확인이므로 신규 추천에서 제외합니다."
    },
    "skinTypes": [
      "민감성",
      "건성"
    ],
    "description": "미국 공식 단종 안내가 확인된 과거 Tolérance Extrême 클렌징 로션",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/212x212q90trim/image/vendor_inventory/2599/84580b2bf08fa177039b211c6b3f7373b0d606fabea0fe50b253a7751611.jpg",
    "link": "https://link.coupang.com/a/gmTSzKrBca",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 28000,
    "volume": "200ml",
    "shortReason": "단종 제품으로 신규 추천 제외",
    "ratingTags": [
      "장벽",
      "민감성",
      "저자극"
    ],
    "usageType": "cleansing_milk",
    "usageAmount": {
      "oily": "소량",
      "normal": "500원 동전 크기",
      "dry": "500원 동전 크기 2회"
    },
    "usage": {
      "when": "필요 시 클렌징 단계",
      "howToUse": [
        "얼굴과 목에 부드럽게 펴 바릅니다.",
        "화장솜으로 가볍게 닦아내고, 필요하면 온천수를 뿌린 뒤 눌러 마무리합니다."
      ],
      "caution": [
        "공식 단종 제품이라 신규 루틴에는 추천하지 않습니다."
      ]
    },
    "activeIngredients": [
      {
        "name": "스쿠알란",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 4,
      "lightweightFit": 3,
      "soothingSupport": 3,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "availabilityReason": "official_discontinued_domestic_current_distribution_not_verified",
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "historical",
      "formulaStatus": "global_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "current_product_identity",
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    }
  },
  {
    "id": 33,
    "name": "에스트라 아토베리어 클렌저",
    "brand": "에스트라",
    "category": "gel_cleanser",
    "hydrationLevel": 4,
    "texture": "gel",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "히알루론산",
      "알란토인",
      "녹차"
    ],
    "careProfile": {
      "hydrationSupport": 4,
      "lightweightFit": 5,
      "soothingSupport": 3,
      "congestionSupport": 0,
      "barrierSupport": 1
    },
    "skinTypes": [
      "건성",
      "민감성"
    ],
    "description": "건조하고 연약한 피부의 노폐물을 부드럽게 씻어내고 세안 후 보습감을 유지하는 젤 타입 약산성 클렌저",
    "isAvailable": false,
    "availabilityReason": "hospital_distribution_purchase_link_not_verified",
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.aestura.com/m/product/view.do?prdSeq=1006"
        }
      ],
      "note": "병원 유통 아토베리어 클렌저 250ml 공식 신원과 22개 전성분을 확인했습니다. 365 젠틀/포밍 150ml과 다른 제품입니다. 기존 비활성 상태는 유지하며 구매 경로 검수만 남습니다."
    },
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/212x212q90trim/image/vendor_inventory/a443/a4a04525b7b8af639640d2beb7ffe5d1884403bcd066d8bfada430219e62.png",
    "link": "https://link.coupang.com/a/gmT1RLGyd2",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 18000,
    "volume": "250ml",
    "shortReason": "제품 신원·유통 검수가 필요해 신규 추천에서 제외한 기록입니다.",
    "ratingTags": [
      "젤클렌저",
      "수부지",
      "저자극"
    ],
    "usageType": "cleanser",
    "usageAmount": {
      "oily": "1~2cm",
      "normal": "1cm",
      "dry": "소량"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "물을 묻혀 거품을 냅니다.",
        "얼굴 전체를 부드럽게 세안합니다.",
        "미온수로 헹궈냅니다."
      ],
      "caution": [
        "과도한 세안은 피부를 건조하게 만들 수 있습니다."
      ]
    },
    "fullIngredients": [
      "정제수",
      "라우릴글루코사이드",
      "코카미도프로필베타인",
      "맥문동추출물",
      "시호추출물",
      "일당귀추출물",
      "피이지-200하이드로제네이티드글리세릴팔메이트",
      "피이지-7글리세릴코코에이트",
      "소듐하이알루로네이트",
      "백년초열매추출물",
      "귤껍질추출물",
      "난추출물",
      "녹차추출물",
      "동백나무잎추출물",
      "알란토인",
      "부틸렌글라이콜",
      "펜틸렌글라이콜",
      "에칠헥실글리세린",
      "디소듐이디티에이",
      "시트릭애씨드",
      "피이지-150펜타에리스리틸테트라스테아레이트",
      "피피지-2하이드록시에칠코카마이드"
    ],
    "activeIngredients": [
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "녹차",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "historical",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    }
  },
  {
    "id": 34,
    "name": "이즈앤트리 그린티 프레시 클렌저",
    "brand": "이즈앤트리",
    "category": "gel_cleanser",
    "hydrationLevel": 8,
    "texture": "gel",
    "concerns": [
      "sebum"
    ],
    "ingredients": [
      "녹차",
      "글리세린",
      "히알루론산"
    ],
    "fullIngredients": [
      "Water",
      "Glycerin",
      "Sodium Cocoyl Alaninate",
      "Disodium Cocoamphodiacetate",
      "Butylene Glycol",
      "Sodium Methyl Cocoyl Taurate",
      "1,2-Hexanediol",
      "Lauryl Hydroxysultaine",
      "Xanthan Gum",
      "Sodium Chloride",
      "Caprylyl Glycol",
      "Acrylates/C10-30 Alkyl Acrylate Crosspolymer",
      "Camellia Sinensis Leaf Powder",
      "Camellia Sinensis Leaf",
      "Camellia Sinensis Leaf Extract",
      "Sodium Phytate",
      "Malt Extract",
      "Hexylene Glycol",
      "Oenothera Biennis (Evening Primrose) Flower Extract",
      "Pinus Palustris Leaf Extract",
      "Pueraria Thunbergiana Root Extract",
      "Ulmus Davidiana Root Extract",
      "Ethylhexylglycerin",
      "Hydrolyzed Glycosaminoglycans",
      "Propanediol",
      "Sodium Hyaluronate Crosspolymer",
      "Sodium Hyaluronate",
      "Benzyl Glycol",
      "Hydrolyzed Hyaluronic Acid",
      "Hyaluronic Acid"
    ],
    "activeIngredients": [
      {
        "name": "녹차 성분",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_global_full_ingredient_list"
      },
      {
        "name": "히알루론산 복합 성분",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_global_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 4,
      "lightweightFit": 9,
      "soothingSupport": 3,
      "congestionSupport": 1,
      "barrierSupport": 1
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "global_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_global_product_page",
          "url": "https://isntree-global.com/products/isntree-green-tea-fresh-cleanser-120ml"
        }
      ],
      "note": "글로벌 공식 전성분은 확인했지만 완제품 인체시험 본문을 확보하지 못해 C로 조정했습니다. 세안제의 유분 세정과 면포 개선 효능을 구분합니다."
    },
    "skinTypes": [
      "지성",
      "수부지"
    ],
    "description": "과잉 유분과 노폐물을 부드럽게 씻어내면서 과도한 세정감을 줄인 산뜻한 젤 클렌저",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/212x212q90trim/image/retail/images/616346333160917-47e1143a-f8a2-453a-a4d0-e1e57405e3fa.jpg",
    "link": "https://link.coupang.com/a/gmT6f2WXmu",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer"
    ],
    "price": 15000,
    "volume": "120ml",
    "shortReason": "번들거림이 많은 지성·수부지 피부가 산뜻하게 데일리 세안하기 좋은 젤 클렌저",
    "ratingTags": [
      "지성",
      "녹차",
      "피지"
    ],
    "usageType": "cleanser",
    "usageAmount": {
      "oily": "1~2cm",
      "normal": "1cm",
      "dry": "소량"
    },
    "usage": {
      "when": "아침 또는 저녁 세안",
      "howToUse": [
        "거품을 충분히 냅니다.",
        "T존 위주로 부드럽게 세안합니다.",
        "미온수로 헹궈냅니다."
      ],
      "caution": [
        "건성 피부는 세안 후 보습을 충분히 해주세요."
      ]
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "공식 전성분·브랜드 설명만 확인했습니다. 정량 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "global_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 35,
    "name": "수이사이 뷰티클리어 파우더 워시 N",
    "brand": "수이사이",
    "category": "enzyme_cleanser",
    "hydrationLevel": 6,
    "texture": "powder",
    "concerns": [
      "deadskin",
      "texture"
    ],
    "ingredients": [
      "프로테아제",
      "리파아제",
      "히알루론산"
    ],
    "skinTypes": [
      "복합성",
      "수부지",
      "지성"
    ],
    "description": "프로테아제·리파아제 효소를 포함한 1회용 파우더 세안제",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/212x212q90trim/image/retail/images/714346960530000-40b05a94-5623-4643-bc32-bb13ea20e55d.jpg",
    "link": "https://link.coupang.com/a/gmT9a2Oudw",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 22000,
    "volume": "0.4g × 32개",
    "shortReason": "거친 피부결·각질 세정용 파우더",
    "ratingTags": [
      "효소",
      "각질",
      "모공"
    ],
    "usageType": "enzyme_cleanser",
    "usageAmount": {
      "oily": "1개",
      "normal": "1개",
      "dry": "1개"
    },
    "usage": {
      "when": "세안 단계",
      "howToUse": [
        "캡슐 1개를 젖은 손에 덜어 물을 더해 거품을 냅니다.",
        "얼굴 전체를 부드럽게 세안한 뒤 충분히 헹굽니다."
      ],
      "caution": [
        "제조사는 피부 상태에 따라 매일 사용 가능하다고 안내하지만, 처음에는 주 1회 정도로 반응을 보며 늘리세요."
      ],
      "guidanceType": "official_directions_with_conservative_starting_frequency"
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "global_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_global_product_page",
          "url": "https://www.kao-kirei.com/ja/item/kbb/suisai/4973167823859/"
        }
      ],
      "note": "일본 공식 흰색 파우더워시N 0.4g×32개 처방 19개를 기록합니다. 검정/금색/녹색 변형과 구분하며 국내 수입 처방 동일성은 미확인입니다. 매일 사용 금지는 제조사 안내가 아니어서 제거했습니다."
    },
    "fullIngredients": [
      "タルク",
      "ココイルイセチオン酸Ｎａ",
      "オレフィン（Ｃ１４-１６）スルホン酸Ｎａ",
      "ラウロイルグルタミン酸Ｎａ",
      "ラウリン酸Ｋ",
      "ミリストイルグルタミン酸Ｎａ",
      "カラギーナン",
      "シルク",
      "メチコン",
      "イソステアリルアルコール",
      "ＢＨＴ",
      "ＤＰＧ",
      "エチルグルコシド",
      "乳酸",
      "水酸化Ｋ",
      "プロテアーゼ",
      "ヒアルロン酸Ｎａ",
      "リパーゼ",
      "メチルパラベン"
    ],
    "activeIngredients": [
      {
        "name": "프로테아제",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "리파아제",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 1,
      "lightweightFit": 9,
      "soothingSupport": 1,
      "congestionSupport": 2,
      "barrierSupport": 0
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogIdentity": {
      "previousName": "수이사이 뷰티클리어 파우더 워시",
      "previousVolume": "32개입",
      "reviewedName": "수이사이 뷰티클리어 파우더 워시 N",
      "reviewedVolume": "0.4g × 32개",
      "note": "일본 공식 흰색 파우더워시N 0.4g×32개 처방 19개를 기록합니다. 검정/금색/녹색 변형과 구분하며 국내 수입 처방 동일성은 미확인입니다. 매일 사용 금지는 제조사 안내가 아니어서 제거했습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "global_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 36,
    "name": "파파레서피 효소 파우더 클렌저",
    "brand": "파파레서피",
    "category": "enzyme_cleanser",
    "hydrationLevel": 5,
    "texture": "powder",
    "concerns": [
      "deadskin",
      "texture"
    ],
    "ingredients": [],
    "skinTypes": [
      "복합성",
      "수부지"
    ],
    "description": "변형 제품 신원이 확정되지 않아 신규 추천에서 제외한 파우더 클렌저 기록",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/212x212q90trim/image/retail/images/40278605056370-0e5825d6-e422-4449-a1c1-c2bc813c06df.png",
    "link": "https://link.coupang.com/a/gmUf8iSbT2",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 18000,
    "volume": "50g",
    "shortReason": "정확한 변형 제품 확인 필요",
    "ratingTags": [],
    "usageType": "enzyme_cleanser",
    "usageAmount": {
      "oily": "1회",
      "normal": "1회",
      "dry": "1회"
    },
    "usage": {
      "when": "주 1~2회 저녁",
      "howToUse": [
        "물을 묻혀 거품을 냅니다.",
        "얼굴 전체를 부드럽게 세안합니다.",
        "충분히 헹궈냅니다."
      ],
      "caution": [
        "민감 피부는 주 1회부터 시작하세요."
      ]
    },
    "evidence": {
      "evidenceLevel": "D",
      "officialProductVerified": false,
      "currentOfficialProductVerified": false,
      "fullIngredientsVerified": false,
      "fullIngredientsMarket": "not_verified",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "unknown",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_related_variant_not_identity_match",
          "url": "https://paparecipe.com/product/detail.html?product_no=1365"
        }
      ],
      "note": "기존 일반 이름은 블레미쉬·가지·티트리 변형을 구분하지 못합니다. 공식 1365 페이지에 공개된 블레미쉬 50g 전성분 30개를 별도 검토하되 기존 제품이 블레미쉬라는 증거가 부족해 신규 추천에서 격리합니다. 파파인1923.92ppm을 기존 미확인 제품의 함량으로 저장하지 않습니다."
    },
    "careProfile": {
      "hydrationSupport": 0,
      "lightweightFit": 0,
      "soothingSupport": 0,
      "congestionSupport": 0,
      "barrierSupport": 0
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "isAvailable": false,
    "availabilityReason": "specific_powder_cleanser_variant_not_verified",
    "activeIngredients": [],
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "historical",
      "formulaStatus": "not_verified",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "current_product_identity",
        "full_ingredient_list",
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    }
  },
  {
    "id": 38,
    "name": "이즈앤트리 그린티 프레쉬 토너",
    "brand": "이즈앤트리",
    "category": "toner",
    "hydrationLevel": null,
    "texture": "light",
    "concerns": [
      "hydration",
      "sebum",
      "soothing"
    ],
    "ingredients": [
      "녹차추출물",
      "알란토인",
      "히알루론산",
      "베타글루칸"
    ],
    "careProfile": {
      "hydrationSupport": 5,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 1,
      "barrierSupport": 1
    },
    "skinTypes": [
      "지성",
      "수부지",
      "복합성"
    ],
    "description": "녹차추출물·알란토인·베타글루칸을 함유한 씻어내지 않는 토너",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/retail/images/1157158040067497-679aa743-9a4f-41ac-ace0-b734210fc477.jpg",
    "link": "https://link.coupang.com/a/gtkyAwlxGD",
    "sensitivitySafe": false,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer"
    ],
    "price": 0,
    "volume": "200ml",
    "shortReason": "세안 후 흡수시키는 토너. 피부별 체감 수분감과 피지 감소 효과는 미확인",
    "caution": [],
    "ratingTags": [
      "세안 후 토너"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "손바닥에 소량",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 정도"
    },
    "usage": {
      "when": "세안 후 첫 단계 / 아침·저녁",
      "howToUse": [
        "세안 후 물기를 가볍게 닦아냅니다.",
        "손바닥에 소량 덜어 얼굴 전체에 펴 바릅니다.",
        "T존은 얇게, 건조한 부위는 한 번 더 눌러줍니다."
      ],
      "caution": [
        "지성 피부는 여러 겹 바르기보다 얇게 사용하는 것이 좋아요."
      ]
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://isntree.com/product/detail.html?product_no=177"
        },
        {
          "sourceType": "official_domestic_ingredients_image",
          "url": "https://isntree01.openhost.cafe24.com/product/green_tea_toner/green_tea_toner_17.jpg"
        }
      ],
      "note": "국내 SKU 177이 현재 연결하는 상품 고시의 녹차추출물 표기는 2400ppm이에요. 기존 24000ppm 기록과 차이가 있으나 배합 변경 여부는 미확인이에요."
    },
    "fullIngredients": [
      "정제수",
      "1,2-헥산다이올",
      "하이드록시아세토페논",
      "녹차추출물(2400ppm)",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "알란토인",
      "다이소듐이디티에이",
      "부틸렌글라이콜",
      "다이포타슘글리시리제이트",
      "하이드롤라이즈드하이알루로닉애씨드",
      "페녹시에탄올",
      "베타-글루칸",
      "은행나무잎추출물",
      "병풀추출물",
      "흰버드나무껍질추출물",
      "로우스위트블루베리추출물",
      "에틸헥실글리세린",
      "대왕송나무잎추출물",
      "당느릅나무뿌리추출물",
      "달맞이꽃꽃추출물",
      "칡뿌리추출물"
    ],
    "activeIngredients": [
      {
        "name": "녹차추출물",
        "concentration": 2400,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "베타글루칸",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "현재 공식 고시의 녹차추출물 2400ppm을 반영했어요. 기존 농도 표기의 차이가 배합 변경인지와 체감 수분감·피지 추가 효과는 미확인이에요.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 39,
    "name": "라운드랩 소나무 진정 시카 토너",
    "brand": "라운드랩",
    "category": "toner",
    "texture": "light",
    "concerns": [
      "deadskin",
      "texture"
    ],
    "ingredients": [
      "소나무잎추출물",
      "병풀추출물",
      "히알루론산",
      "PHA",
      "LHA"
    ],
    "skinTypes": [],
    "description": "PHA·LHA와 소나무잎·병풀추출물을 함유한 피부결 관리 토너",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/1025_amir_coupang_oct_80k/b56e/a3dac60206c68d62cac469185e5ce5dd83b73e6a525749a1c4aa7d6f6bbf.jpg",
    "link": "https://link.coupang.com/a/gtkDSvmYcm",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn"
    ],
    "price": 0,
    "volume": "250ml",
    "shortReason": "각질 성분이 있어 별도 관리 단계에서 고려",
    "caution": [
      "다른 각질 관리 제품과 같은 날 겹쳐 쓰지 않도록 조절하세요."
    ],
    "ratingTags": [
      "워터 토너",
      "PHA·LHA 함유"
    ],
    "usageType": "toner",
    "usageAmount": {
      "oily": "손바닥에 소량",
      "normal": "500원 동전 크기 정도",
      "dry": "500원 동전 크기 정도"
    },
    "usage": {
      "when": "저녁 토너 단계",
      "howToUse": [
        "세안 후 화장솜이나 손에 덜어 얼굴 전체에 가볍게 바릅니다.",
        "처음에는 주 1회 정도로 시작해 피부 반응을 확인합니다."
      ],
      "caution": [
        "PHA/LHA 함유 제품이므로 다른 각질 케어 제품과 같은 날 겹치지 않게 조절하세요.",
        "낮에 사용할 경우 자외선 차단제를 함께 사용하세요."
      ],
      "guidanceType": "internal_conservative_starting_frequency"
    },
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://roundlab.co.kr/product/detail.html?product_no=219"
        },
        {
          "sourceType": "official_domestic_ingredients_image",
          "url": "https://ai.esmplus.com/roundlab/LOCAL/P/LT_P250/LT_P250_03.jpg"
        }
      ],
      "note": "공식 국내 SKU 219의 250ml 전성분 24종이 기존 고시와 일치한다. 시카 복합원료 이름과 개별 공개 함량을 구분했다."
    },
    "fullIngredients": [
      "정제수",
      "프로판다이올",
      "글리세린",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "하이알루로닉애씨드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "소듐하이알루로네이트",
      "소나무잎추출물(5,010ppm)",
      "에틸헥실글리세린",
      "병풀추출물(60.6ppm)",
      "인도멀구슬나무잎추출물",
      "인도멀구슬나무꽃추출물",
      "글라이코프로테인(1.002ppm)",
      "글루코노락톤",
      "카프릴로일살리실릭애씨드",
      "소듐시트레이트",
      "하이드록시아세토페논",
      "아시아티코사이드(0.0501ppm)",
      "아시아틱애씨드(0.0501ppm)",
      "마데카소사이드(0.0501ppm)",
      "마데카식애씨드(0.0501ppm)",
      "다이소듐이디티에이",
      "시트릭애씨드"
    ],
    "activeIngredients": [
      {
        "name": "소나무잎추출물",
        "concentration": 5010,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "병풀추출물",
        "concentration": 60.6,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "PHA",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "LHA",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "글라이코프로테인",
        "concentration": 1.002,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "아시아티코사이드",
        "concentration": 0.0501,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "아시아틱애씨드",
        "concentration": 0.0501,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "마데카소사이드",
        "concentration": 0.0501,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "마데카식애씨드",
        "concentration": 0.0501,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "공식 상세에 Dermatest 30명 단회 첩포 자료와 국내 피부 자극시험 요약이 있다. 보습·각질 지표 대조와 현행 판매 배치의 반복 사용 근거는 미확인이다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "human_evidence_applicability",
        "basic_usage_guidance"
      ],
      "careProfileNote": "각질이 신경 쓰일 때 비교할 워터 토너다. 글루코노락톤·카프릴로일살리실릭애씨드 농도와 이 제품의 각질·보습 효과, 피부별 반복 사용 적합도가 미확인이다. 공식 단회 첩포 자료로 수분감 단계나 민감 피부 추천을 부여하지 않는다.",
      "remainingGaps": [
        "same_formula_moisture_and_exfoliation",
        "same_formula_repeated_use_tolerability",
        "same_version_review_sample"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 42,
    "name": "에스트라 테라크네365 수딩 액티브 모이스처라이저",
    "brand": "에스트라",
    "category": "cream",
    "texture": "gel",
    "concerns": [
      "hydration",
      "sebum",
      "texture"
    ],
    "ingredients": [
      "나이아신아마이드",
      "살리실산",
      "히알루론산",
      "징크클로라이드"
    ],
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "카프릴릭/카프릭트라이글리세라이드",
      "나이아신아마이드",
      "아이소펜틸다이올",
      "세테아릴알코올",
      "다이메티콘",
      "폴리글리세릴-10스테아레이트",
      "베헤닐알코올",
      "카보머",
      "다이포타슘글리시리제이트",
      "포타슘하이드록사이드",
      "살리실릭애씨드",
      "다이소듐이디티에이",
      "에틸헥실글리세린",
      "소듐하이알루로네이트",
      "징크클로라이드",
      "토코페롤"
    ],
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_brand_owner_product_page",
          "url": "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=150100000179&onlineProdSn=57282"
        },
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.aestura.com/web/product/view.do?prdSeq=1110"
        }
      ],
      "note": "아모레몰 60ml 단품과 에스트라 국내 상세의 전성분 18개가 기존 처방 기록과 일치해요. 나이아신아마이드·살리실릭애씨드·소듐하이알루로네이트의 함량은 미공개예요."
    },
    "skinTypes": [
      "지성",
      "수부지",
      "복합성"
    ],
    "description": "나이아신아마이드·살리실산 함유 유수분 밸런스용 수분 크림",
    "image": "https://thumbnail6.coupangcdn.com/thumbnails/remote/492x492q90trim/image/vendor_inventory/9276/4bed48ca6753310a5aeb166677ff815f4dd0356dc15ec568e7d8884dffa6.jpg",
    "link": "https://link.coupang.com/a/gtk9l8COtg",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer"
    ],
    "price": 0,
    "volume": "60ml",
    "shortReason": "유수분 균형과 거친 피부결 관리용 크림",
    "caution": [
      "살리실산이 포함되어 있어 다른 BHA·AHA 각질 관리 제품과 겹쳐 사용하지 않도록 주의하세요.",
      "민감하거나 자극받은 피부는 적은 양부터 피부 반응을 확인하세요."
    ],
    "ratingTags": [
      "살리실산 함유",
      "수분 크림"
    ],
    "usageType": "cream",
    "usageAmount": {
      "oily": "완두콩 1개보다 적게",
      "normal": "완두콩 1개 정도",
      "dry": "완두콩 1~2개 정도"
    },
    "usage": {
      "when": "세럼 다음 단계 / 아침·저녁",
      "howToUse": [
        "세럼이 흡수된 후 소량만 덜어냅니다.",
        "피지와 번들거림이 적은 부위부터 얇게 바릅니다.",
        "T존은 아주 적은 양만 사용합니다."
      ],
      "caution": [
        "처음에는 밤에 소량으로 시작해 피부 반응을 확인하세요."
      ]
    },
    "activeIngredients": [
      {
        "name": "나이아신아마이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "살리실산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "징크클로라이드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "sebum_4w",
          "result": {
            "reportedPercent": 24.6,
            "direction": "decrease"
          },
          "sampleSize": 20,
          "duration": "4주",
          "studyPeriod": "2022-11-08~2022-12-06",
          "institute": "P&K 피부임상연구센타",
          "populationScope": "평균 26세 성인 남녀",
          "note": "피지 지표입니다. 여드름 치료 효과로 표시하지 않습니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "hydration_and_roughness_immediate",
          "result": {
            "hydrationPercent": 65.1,
            "roughnessPercent": 12.5
          },
          "sampleSize": 31,
          "duration": "1회 사용 직후",
          "studyPeriod": "2022-12-16~2022-12-22",
          "institute": "P&K 피부임상연구센타",
          "populationScope": "평균 28세 성인 남녀",
          "note": "즉시 수분량과 거칠기 지표입니다."
        }
      ],
      "note": "아모레몰 상세 이미지 근거입니다. 패치/반복첩포 시험은 안전성 참고로만 봅니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "peer_reviewed_ingredient_evidence",
        "basic_usage_guidance"
      ],
      "careProfileNote": "제조사 시험의 도포 직후 수분량과 4주 유분량을 확인했어요. 시험 처방과 현행 60ml의 일치, 대조군, 수분감 단계와 마무리감은 미확인이에요.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "study_formula_match",
        "hydration_and_finish_fit"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 44,
    "name": "토리든 다이브인 저분자 히알루론산 토너",
    "brand": "토리든",
    "category": "toner",
    "hydrationLevel": 3,
    "texture": "watery",
    "concerns": [
      "hydration"
    ],
    "ingredients": [
      "글리세린",
      "베타인",
      "판테놀",
      "하이알루로닉애씨드",
      "엑토인"
    ],
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "다이프로필렌글라이콜",
      "1,2-헥산다이올",
      "글리세린",
      "베타인",
      "알란토인",
      "판테놀",
      "소듐하이알루로네이트크로스폴리머",
      "소듐하이알루로네이트",
      "소듐아세틸레이티드하이알루로네이트",
      "하이드롤라이즈드소듐하이알루로네이트",
      "하이드롤라이즈드하이알루로닉애씨드(200ppm)",
      "엑토인",
      "감초추출물",
      "2,3-부탄다이올",
      "쇠비름추출물",
      "트레할로오스",
      "알지닌",
      "펜틸렌글라이콜",
      "말라카이트추출물",
      "다이소듐이디티에이",
      "에틸헥실글리세린"
    ],
    "activeIngredients": [
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "엑토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "disclosedConcentrations": [
      {
        "name": "하이드롤라이즈드하이알루로닉애씨드",
        "concentration": 200,
        "unit": "ppm",
        "concentrationVerified": true,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 7,
      "lightweightFit": 9,
      "soothingSupport": 4,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "formula_verified",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": true,
      "priceVerified": false,
      "lastVerifiedAt": "2026-11-13",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.torriden.com/goods/goods_view.php?goodsNo=2269"
        },
        {
          "sourceType": "official_domestic_full_ingredient_list",
          "url": "https://torriden.jpg1.kr/torriden/product/2.5/DI/toner/99.png"
        },
        {
          "sourceType": "official_domestic_formula_cross_check",
          "url": "https://www.ssg.com/item/itemView.ssg?itemId=1000056812704"
        }
      ],
      "note": "국내 공식 [NEW] 300ml 현행 처방. 구형 100ppm 대신 현행 단일 성분 200ppm을 기록. 구형·해외 시험 결과를 승계하지 않음."
    },
    "catalogAudit": {
      "reviewedAt": "2026-11-13",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "공식 전성분과 제형·보습 역할을 비교한 내부 평가. 개별 효능의 크기나 개선율을 뜻하지 않음.",
      "remainingGaps": [
        "independent_clinical_efficacy",
        "live_stock",
        "retailer_batch_formula_match"
      ]
    },
    "clinicalEvidence": {
      "humanStudyAvailable": null,
      "humanStudyVerified": false,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false
    },
    "skinTypes": [
      "건성",
      "민감성",
      "중성"
    ],
    "description": "건조한 피부에서 크림 전에 가볍게 수분을 보충할 때 비교하는 워터 토너예요.",
    "shortReason": "보습제 전 가벼운 수분 보충",
    "caution": [
      "처음엔 소량으로 피부 반응을 확인하고, 따가움이나 붉어짐이 생기면 중단해요."
    ],
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "ratingTags": [
      "보습제 전 가벼운 수분 보충"
    ],
    "volume": "300ml",
    "price": null,
    "isAvailable": true,
    "image": "/products/catalog-44.webp",
    "imageSource": {
      "url": "https://godomall-storage.cdn-nhncommerce.com/4d7876b81b0d37f8a7cfa4d402d68be4/goods/2269/image/detail/2269_detail_033.png",
      "sourceType": "official_product_image",
      "checkedAt": "2026-11-13"
    },
    "link": "https://www.torriden.com/goods/goods_view.php?goodsNo=2269",
    "purchaseSource": {
      "provider": "official",
      "label": "공식몰",
      "verification": "official_domestic_product_page",
      "liveStockVerified": false,
      "note": "300ml 옵션과 포장 성분표를 확인해요. 재고는 판매처 기준이에요."
    },
    "usageType": "toner",
    "usage": {
      "when": "세안 후 토너 단계",
      "howToUse": [
        "적당량을 덜어 문지르지 않고 부드럽게 흡수시켜요."
      ]
    },
    "usageAmount": {
      "normal": "제품 안내를 따라 소량부터"
    }
  },
  {
    "id": 45,
    "name": "에스트라 아토베리어365 하이드로 에센스",
    "brand": "에스트라",
    "category": "serum",
    "hydrationLevel": 2,
    "texture": "essence",
    "concerns": [
      "hydration",
      "barrier"
    ],
    "ingredients": [
      "글리세린",
      "스쿠알란",
      "천연보습인자(NMF)",
      "우레아",
      "유사 세라마이드(하이드록시프로필비스팔미타마이드엠이에이)",
      "콜레스테롤"
    ],
    "fullIngredients": [
      "정제수",
      "부틸렌글라이콜",
      "글리세린",
      "스쿠알란",
      "1,2-헥산다이올",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "카보머",
      "트로메타민",
      "글리세릴카프릴레이트",
      "에틸헥실글리세린",
      "다이소듐이디티에이",
      "낫토검",
      "스테아릭애씨드",
      "하이드록시프로필비스팔미타마이드엠이에이",
      "만니톨",
      "피씨에이",
      "락틱애씨드",
      "글루코오스",
      "글라이신",
      "우레아",
      "소듐글리세로포스페이트",
      "세린",
      "글루타믹애씨드",
      "토코페롤",
      "아크릴레이트/암모늄메타크릴레이트코폴리머",
      "포타슘마그네슘아스파테이트",
      "아스파틱애씨드",
      "류신",
      "소듐클로라이드",
      "알라닌",
      "라이신",
      "알지닌",
      "칼슘글루코네이트",
      "마그네슘글루코네이트",
      "타이로신",
      "페닐알라닌",
      "프롤린",
      "트레오닌",
      "발린",
      "아이소류신",
      "시트릭애씨드",
      "콜레스테롤",
      "히스티딘",
      "실리카",
      "아세틸글루코사민",
      "크레아틴",
      "우릭애씨드",
      "시스테인",
      "메티오닌"
    ],
    "activeIngredients": [
      {
        "name": "글리세린",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "스쿠알란",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "우레아",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이드록시프로필비스팔미타마이드엠이에이",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "콜레스테롤",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 9,
      "lightweightFit": 6,
      "soothingSupport": 3,
      "congestionSupport": 0,
      "barrierSupport": 7
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.aestura.com/web/product/view.do?prdSeq=1071"
        },
        {
          "sourceType": "official_domestic_brand_reported_study",
          "url": "https://image.aestura.com/upload/editor/204e4def-3d9e-480d-bb2a-66a4688b189e.png"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "studies": [
        {
          "endpoint": "skin_irritation_patch_test",
          "sampleSize": 32,
          "duration": "48_hours",
          "studyPeriod": "2022-12-19/2022-12-22",
          "institute": null,
          "result": "brand_reported_tested"
        },
        {
          "endpoint": "non_comedogenic_test",
          "sampleSize": 22,
          "duration": "4_weeks",
          "studyPeriod": "2023-01-16/2023-02-16",
          "institute": null,
          "populationScope": "acne_prone_skin",
          "result": "brand_reported_tested"
        },
        {
          "endpoint": "repeated_patch_sensitization_test",
          "sampleSize": 54,
          "duration": null,
          "studyPeriod": "2023-01-02/2023-02-10",
          "institute": null,
          "result": "brand_reported_tested"
        }
      ],
      "note": "현재 국내 공식 상세 이미지의 브랜드 시험 요약입니다. 시험기관 이름·전체 보고서·대조군·통계 정보와 시험 당시 처방의 현재 판매 처방 동일성은 미확인입니다. 시험 완료는 모든 사람의 무자극·알레르기 없음·모공 막힘 없음을 보장하지 않으며 여드름 치료 근거가 아닙니다."
    },
    "consumerEvidence": {
      "sourceType": "brand_reported_self_assessment",
      "sampleSize": 292,
      "surveyPeriod": "2020-10",
      "platform": "화해",
      "outcomes": [
        {
          "endpoint": "texture_satisfaction",
          "agreementPercent": 99
        },
        {
          "endpoint": "hydration_feeling_after_one_use",
          "agreementPercent": 95
        },
        {
          "endpoint": "absorption_satisfaction",
          "agreementPercent": 95
        }
      ],
      "note": "참가자의 주관적 만족도 설문이며 피부 수분량·장벽 개선율을 측정한 결과가 아닙니다. 추천 점수나 사용자의 예상 개선량으로 환산하지 않습니다."
    },
    "skinTypes": [
      "건성",
      "민감성",
      "수부지",
      "복합성"
    ],
    "description": "속당김이 신경 쓰이는 피부에 수분과 보습 성분을 공급해 피부 장벽의 수분 유지에 도움을 주는 에센스",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/1025_amir_coupang_oct_80k/02ea/6c19ed5d20b7ba47ef2312a32faabc6b065f55a519cd7dbf60c3b62a970e.jpg",
    "link": "https://link.coupang.com/a/hpwkEOhMfQ",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "200ml",
    "shortReason": "속당김이 있는 피부의 수분·장벽 보습을 함께 보조하는 유백색 에센스",
    "caution": [
      "개인에 따라 자극이나 알레르기 반응이 생길 수 있으니 처음에는 적은 양으로 반응을 확인하세요.",
      "논코메도제닉 시험은 여드름 치료 효과나 모든 피부의 막힘 없음을 뜻하지 않습니다."
    ],
    "ratingTags": [
      "장벽",
      "고보습",
      "건성"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "손바닥에 소량부터, 피부 반응에 따라 조절",
      "normal": "손바닥에 얼굴 전체에 바를 적당량",
      "dry": "적당량을 바르고 건조한 부위에 얇게 덧바름"
    },
    "usage": {
      "when": "세안 후 첫 단계 또는 토너 다음 / 아침·저녁",
      "howToUse": [
        "아침·저녁 세안 후 손바닥에 적당량을 덜어냅니다.",
        "얼굴 전체에 문지르지 말고 눌러 흡수시킵니다.",
        "건조한 부위는 얇게 한 번 더 덧발라줍니다."
      ],
      "caution": [
        "유백색 제형으로 사용감은 개인마다 다르니 적은 양부터 조절하세요."
      ]
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "현행 국내 200ml 고시와 기존 전성분이 일치합니다. 피부 유형별 수분감 단계와 현행 처방의 보습·민감 피부 적합도 검증을 기다립니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "current_formula_product_fit",
        "verified_current_version_use_experience"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 47,
    "name": "웰라쥬 리얼 히알루로닉 블루 100 앰플",
    "brand": "웰라쥬",
    "category": "serum",
    "hydrationLevel": 2,
    "texture": "ampoule",
    "concerns": [
      "hydration",
      "soothing"
    ],
    "ingredients": [
      "히알루론산",
      "글리세린",
      "판테놀",
      "베타-글루칸"
    ],
    "skinTypes": [
      "건성",
      "중성"
    ],
    "description": "글리세린·판테놀과 여러 히알루론산 원료를 담은 가벼운 수분 보조 앰플",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/retail/images/23109275375806-66e0449b-a752-47ae-af83-e535209617b9.jpg",
    "link": "https://link.coupang.com/a/hpwv7OCCzc",
    "sensitivitySafe": true,
    "beginnerFriendly": true,
    "seasons": [
      "autumn",
      "winter",
      "spring"
    ],
    "price": 0,
    "volume": "100ml",
    "shortReason": "건조함과 속당김의 수분 보충용 앰플로 고려할 수 있으며, 브랜드가 보습 관련 인체시험 요약을 공개함",
    "caution": [
      "제품명의 100과 원료 순도 100%는 앰플 전체가 히알루론산 100%라는 뜻이 아닙니다.",
      "저자극 시험 표기가 모든 민감 피부의 무자극을 보장하지 않습니다.",
      "수분 세럼만으로 건조함이 남으면 크림을 함께 사용하세요."
    ],
    "ratingTags": [
      "수분앰플",
      "가벼운보습",
      "속당김"
    ],
    "usageType": "serum",
    "usageAmount": {
      "oily": "적당량을 얇게 / 소량부터",
      "normal": "적당량을 골고루",
      "dry": "적당량 사용 후 건조한 부위만 필요 시 덧바르기"
    },
    "usage": {
      "when": "토너 다음·크림 전 단계 / 아침·저녁",
      "howToUse": [
        "토너 사용 후 적당량을 덜어냅니다.",
        "얼굴에 얇게 펴 바르고 가볍게 흡수시킵니다.",
        "피부 반응에 따라 건조한 부위만 덧바르고 크림으로 마무리합니다."
      ],
      "caution": [
        "처음에는 작은 부위에 소량부터 반응을 확인하세요.",
        "상처가 있는 부위는 피하고 붉어짐·부어오름·가려움 등 이상 반응이 있으면 중단하고 상담하세요."
      ]
    },
    "fullIngredients": [
      "정제수",
      "프로판다이올",
      "펜틸렌글라이콜",
      "글리세린",
      "1,2-헥산다이올",
      "판테놀",
      "메틸프로판다이올",
      "소듐아크릴릭애씨드/엠에이코폴리머",
      "부틸렌글라이콜",
      "참마뿌리추출물",
      "잔탄검",
      "소듐시트레이트",
      "에틸헥실글리세린",
      "소듐하이알루로네이트(1,000ppm)",
      "글라이코실트레할로오스",
      "하이드로제네이티드스타치하이드롤리세이트",
      "시트릭애씨드",
      "라피노오스",
      "아데노신",
      "레시틴",
      "트라이소듐에틸렌다이아민다이석시네이트",
      "카프릴릴글라이콜",
      "사카라이드아이소머레이트",
      "폴리쿼터늄-51",
      "말라카이트추출물",
      "알지닌",
      "소듐디엔에이",
      "갈랑가갈랑갈추출물",
      "바이오사카라이드검-1",
      "사이아노코발아민",
      "토코페롤",
      "카프릴릭/카프릭트라이글리세라이드",
      "하이드로제네이티드레시틴",
      "하이드롤라이즈드하이알루로닉애씨드(0.100052ppm)",
      "하이드롤라이즈드소듐하이알루로네이트(0.1ppm)",
      "수크로오스라우레이트",
      "소듐스테아로일글루타메이트",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "글라이신",
      "세린",
      "히스티딘",
      "돌콩추출물",
      "라이소레시틴",
      "플로레틴",
      "테트라하이드로피페린",
      "다이메틸아이소소바이드",
      "소듐하이알루로네이트크로스폴리머(2.08ppb)",
      "벤질글라이콜",
      "하이드롤라이즈드글라이코사미노글리칸",
      "올레일알코올",
      "베타-글루칸",
      "하이드록시프로필트라이모늄하이알루로네이트(0.012ppb)",
      "하이알루로닉애씨드(0.001ppb)",
      "소듐아세틸레이티드하이알루로네이트(0.0002ppb)"
    ],
    "activeIngredients": [
      {
        "name": "소듐하이알루로네이트",
        "concentration": 1000,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이드롤라이즈드하이알루로닉애씨드",
        "concentration": 0.100052,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이드롤라이즈드소듐하이알루로네이트",
        "concentration": 0.1,
        "unit": "ppm",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐하이알루로네이트크로스폴리머",
        "concentration": 2.08,
        "unit": "ppb",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이드록시프로필트라이모늄하이알루로네이트",
        "concentration": 0.012,
        "unit": "ppb",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "하이알루로닉애씨드",
        "concentration": 0.001,
        "unit": "ppb",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐아세틸레이티드하이알루로네이트",
        "concentration": 0.0002,
        "unit": "ppb",
        "concentrationVerified": true,
        "concentrationBasis": "ingredient_fraction",
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "소듐디엔에이",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      },
      {
        "name": "베타-글루칸",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_domestic_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 9,
      "lightweightFit": 8,
      "soothingSupport": 6,
      "congestionSupport": 0,
      "barrierSupport": 2
    },
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.wellage.co.kr/product/detail.html?product_no=1010"
        },
        {
          "sourceType": "official_domestic_brand_material",
          "url": "https://www.wellage.co.kr/detail/ha_ample_100_06_04.gif"
        },
        {
          "sourceType": "official_domestic_brand_material",
          "url": "https://www.wellage.co.kr/detail/ha_ample_100_08_03.gif"
        },
        {
          "sourceType": "official_domestic_brand_material",
          "url": "https://www.wellage.co.kr/detail/ha_ample_100_13_04.jpg"
        },
        {
          "sourceType": "official_domestic_brand_material",
          "url": "https://www.wellage.co.kr/detail/ha_ample_100_17_01.gif"
        },
        {
          "sourceType": "official_domestic_brand_material",
          "url": "https://www.wellage.co.kr/detail/ha_ample_100_20_04.jpg"
        },
        {
          "sourceType": "official_domestic_brand_material",
          "url": "https://www.wellage.co.kr/detail/ha_ample_100_13_02.jpg"
        }
      ],
      "note": "기존 검수 기록을 보존했습니다."
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported",
      "humanStudyAvailable": true,
      "currentFormulaStudyMatchVerified": false,
      "studies": [
        {
          "sampleSize": null,
          "studyPeriod": null,
          "institute": "피엔케이피부임상연구센타(주)",
          "endpoint": "instant_moisture_density_comparison",
          "duration": "immediate",
          "reportedComparisonPercent": 521.9,
          "comparator": "자사 리얼 히알루로닉 블루 앰플 1세대 100%",
          "note": "자사 이전 제품을 100%로 둔 비교 홍보 수치입니다. 사용 전 대비 증가율이나 시장 전체 대비 5배 효능으로 해석하지 않습니다. 계산식은 미확인입니다."
        },
        {
          "sampleSize": null,
          "studyPeriod": null,
          "institute": "피엔케이피부임상연구센타(주)",
          "endpoint": "stratum_corneum_moisture_to_30_layers",
          "duration": "10 seconds after use",
          "resultPercent": 195.7,
          "direction": "improvement",
          "note": "피부 표면 각질층 30층 관련 시험 표기를 보존합니다. 진피 침투·전신 수분·개인의 속당김 개선율로 확대하지 않습니다."
        },
        {
          "sampleSize": null,
          "studyPeriod": null,
          "institute": "피엔케이피부임상연구센타(주)",
          "endpoint": "moisture_retention",
          "duration": "100 hours after one use",
          "result": "브랜드 100시간 피부 속 보습 지속력 시험 표기",
          "note": "상세 정량값·표본·기간은 미확인입니다."
        },
        {
          "sampleSize": null,
          "studyPeriod": null,
          "institute": "피엔케이피부임상연구센타(주)",
          "endpoint": "instant_surface_skin_moisture",
          "duration": "immediate after one use",
          "resultPercent": 111,
          "direction": "increase",
          "note": "원문 사용 전 33.906·직후 71.545 표기, 즉각적·일시적 결과입니다."
        },
        {
          "sampleSize": null,
          "studyPeriod": null,
          "institute": "피엔케이피부임상연구센타(주)",
          "endpoint": "sensitive_skin_primary_irritation",
          "duration": null,
          "result": "브랜드 실제 민감 피부 대상 저자극 표기",
          "note": "자극지수·표본·기간·부착 및 관찰 방법은 미확인입니다."
        }
      ],
      "note": "브랜드가 공개한 시험 요약입니다. 전체 보고서·대조군·통계와 시험 당시 처방의 현재 처방 동일성은 미확인입니다. 개인의 기대 개선량·질환 치료율·타 제품 대비 효능으로 쓰지 않습니다."
    },
    "consumerEvidence": {
      "sourceType": "brand_reported_self_assessment",
      "sampleSize": null,
      "duration": null,
      "studyPeriod": null,
      "institute": "피엔케이피부임상연구센타(주)",
      "responseThreshold": "at_least_neutral",
      "outcomes": [
        {
          "endpoint": "inner_dryness_feeling",
          "agreementPercent": 100
        },
        {
          "endpoint": "layered_hydration_feeling",
          "agreementPercent": 100
        },
        {
          "endpoint": "plumping_feeling",
          "agreementPercent": 100
        },
        {
          "endpoint": "lasting_moisture_feeling",
          "agreementPercent": 100
        },
        {
          "endpoint": "fast_non_sticky_absorption_feeling",
          "agreementPercent": 100
        }
      ],
      "note": "브랜드 설문에서 보통 이상 응답을 긍정으로 계산한 비율입니다. 척도 전체·표본·기간 미확인. 치료 성공률·수분 개선율이나 엄격한 동의율로 해석하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
  {
    "id": 48,
    "name": "에스트라 아토베리어365 세럼",
    "brand": "에스트라",
    "category": "serum",
    "hydrationLevel": 1,
    "texture": "serum",
    "concerns": [
      "hydration",
      "barrier",
      "soothing"
    ],
    "ingredients": [],
    "isAvailable": false,
    "availabilityReason": "current_product_identity_not_verified",
    "evidence": {
      "evidenceLevel": "D",
      "officialProductVerified": false,
      "currentOfficialProductVerified": false,
      "fullIngredientsVerified": false,
      "fullIngredientsMarket": "not_verified",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "unknown",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_brand_lineup_identity_check",
          "url": "https://www.aestura.com/m/product/list.do"
        }
      ],
      "note": "현재 아토베리어365 세럼40ml 신원을 확인하지 못했습니다. 하이드로 에센스40ml, 세라히알 앰플30ml 등과 섞지 않고 비활성 기록을 보존합니다."
    },
    "skinTypes": [
      "건성",
      "민감성"
    ],
    "description": "현재 제품 신원을 확인하지 못해 신규 추천에서 제외한 과거 데이터",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/657x657q90trim/image/vendor_inventory/ee29/5d1491fe3223b17a5dc3d3ca089e1a2ad6fedbe3e43ce30c4ad7d07b93b4.jpg",
    "link": "https://link.coupang.com/a/hpwy2BjV0e",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "40ml",
    "shortReason": "제품 신원·유통 검수가 필요해 신규 추천에서 제외한 기록입니다.",
    "caution": [],
    "ratingTags": [],
    "usageType": "serum",
    "usageAmount": {
      "oily": "1방울 정도",
      "normal": "2방울 정도",
      "dry": "2~3방울 정도"
    },
    "usage": {
      "when": "토너 다음 단계 / 아침·저녁",
      "howToUse": [
        "토너가 흡수된 뒤 적당량을 덜어냅니다.",
        "볼, 입가, 턱처럼 건조한 부위에 먼저 바릅니다.",
        "피부가 예민할 때는 문지르지 말고 눌러 흡수시킵니다."
      ],
      "caution": [
        "지성 피부에는 무겁게 느껴질 수 있어 건성 루틴 위주로 추천합니다."
      ]
    },
    "careProfile": {
      "hydrationSupport": 0,
      "lightweightFit": 0,
      "soothingSupport": 0,
      "congestionSupport": 0,
      "barrierSupport": 0
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "activeIngredients": [],
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "historical",
      "formulaStatus": "not_verified",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "current_product_identity",
        "full_ingredient_list",
        "domestic_formula_match",
        "purchase_link",
        "price",
        "human_study_details"
      ]
    }
  },
  {
    "id": 49,
    "name": "코스알엑스 AHA/BHA 클래리파잉 트리트먼트 토너",
    "aliases": [
      "코스알엑스 아하바하 클래리파잉 토너 미스트"
    ],
    "brand": "코스알엑스",
    "category": "toner",
    "hydrationLevel": 4,
    "texture": "light",
    "concerns": [
      "deadskin",
      "texture"
    ],
    "ingredients": [
      "글라이콜릭애씨드",
      "베타인살리실레이트",
      "판테놀",
      "알란토인"
    ],
    "fullIngredients": [
      "미네랄워터",
      "흰버드나무껍질수",
      "사과수",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "소듐락테이트",
      "글라이콜릭애씨드",
      "베타인살리실레이트",
      "알란토인",
      "판테놀",
      "에틸헥산다이올"
    ],
    "evidence": {
      "evidenceLevel": "C",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "domestic_official",
      "domesticFormulaVerified": true,
      "concentrationDisclosure": "not_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-12-01",
      "sources": [
        {
          "sourceType": "official_domestic_product_page",
          "url": "https://www.cosrx.co.kr/product/%EC%95%84%ED%95%98%EB%B0%94%ED%95%98-%ED%81%B4%EB%9E%98%EB%A6%AC%ED%8C%8C%EC%9E%89-%ED%86%A0%EB%84%88-%EB%AF%B8%EC%8A%A4%ED%8A%B8-150ml/164/"
        },
        {
          "sourceType": "official_domestic_product_declaration",
          "url": "https://cosrxinc.jpg3.kr/cosrximg/cosrx/product/ahabha-toner/1000_ahabha-toner150.jpg"
        }
      ],
      "note": "국내 공식 전성분 11개를 기록합니다. 글라이콜릭애씨드와 베타인살리실레이트 함량의 현행 공식 근거를 확보하지 못해 0.1%를 추정 입력하지 않습니다."
    },
    "skinTypes": [
      "건성",
      "중성",
      "복합성",
      "수부지"
    ],
    "description": "글라이콜릭애씨드·베타인살리실레이트 함유 각질 관리 토너",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/retail/images/80755316256044-ba3f756a-81ac-4183-85bb-9a14b24708f5.jpg",
    "link": "https://link.coupang.com/a/hubSfuGY2e",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "150ml",
    "shortReason": "피부결·각질 관리용 토너. 함량은 미확인",
    "caution": [
      "처음에는 주 2~3회부터 시작하세요.",
      "따가움이나 붉어짐이 생기면 사용 빈도를 줄이세요.",
      "다른 AHA·BHA·레티놀 제품과 같은 날 겹쳐 사용하지 마세요."
    ],
    "ratingTags": [
      "좁쌀",
      "블랙헤드",
      "AHA/BHA 각질관리"
    ],
    "usageType": "exfoliating_toner",
    "usageAmount": {
      "oily": "화장솜 또는 손바닥에 소량",
      "normal": "화장솜 또는 손바닥에 소량",
      "dry": "건조한 부위를 피해서 소량"
    },
    "usage": {
      "when": "저녁 토너 단계",
      "howToUse": [
        "세안 후 화장솜에 덜어 피부결을 따라 가볍게 닦아냅니다.",
        "처음에는 주 1회 정도로 시작해 피부 반응을 확인합니다."
      ],
      "caution": [
        "눈가와 손상된 피부는 피하세요.",
        "낮에 사용할 경우 자외선 차단제를 함께 사용하세요."
      ],
      "guidanceType": "internal_conservative_starting_frequency"
    },
    "activeIngredients": [
      {
        "name": "글라이콜릭애씨드",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "베타인살리실레이트",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "알란토인",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "careProfile": {
      "hydrationSupport": 3,
      "lightweightFit": 9,
      "soothingSupport": 2,
      "congestionSupport": 2,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "not_verified",
      "humanStudyAvailable": null,
      "studies": [],
      "note": "완제품 인체적용시험 상세를 확보하지 못했습니다. 원료 설명·저자극 표기·사용감 후기에서 효능 수치를 추정하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-12-01",
      "status": "recheck_hold",
      "formulaStatus": "domestic_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "국내 현행 150ml 고시와 기존 전성분이 일치해 식별과 검색을 유지합니다. 현행 산 농도·pH, 피부결 적합도 및 체감 수분감 검증이 부족해 추천을 보류합니다.",
      "remainingGaps": [
        "purchase_link",
        "price",
        "human_study_details",
        "current_formula_product_fit",
        "verified_current_version_use_experience"
      ]
    },
    "isAvailable": true,
    "legacyLookupIds": [
      "lookup:cosrx:164"
    ]
  },
  {
    "id": 50,
    "name": "바이위시트렌드 만델릭 애씨드 젠틀 엑스폴리에이팅 토너",
    "brand": "바이위시트렌드",
    "category": "toner",
    "hydrationLevel": 3,
    "texture": "watery",
    "concerns": [
      "deadskin",
      "texture"
    ],
    "ingredients": [
      "만델릭애씨드",
      "판테놀",
      "병풀",
      "히알루론산",
      "베타글루칸"
    ],
    "fullIngredients": [
      "Water (Aqua)",
      "Mandelic Acid",
      "Butylene Glycol",
      "Panthenol",
      "Glycyrrhiza Glabra (Licorice) Root Extract",
      "Prunus Amygdalus Dulcis (Sweet Almond) Fruit Extract",
      "Sorbitan Sesquioleate",
      "Centella Asiatica Extract",
      "Houttuynia Cordata Extract",
      "Sorbitol",
      "Glycerin",
      "Dimethyl Sulfone",
      "Beta-Glucan",
      "Chlorphenesin",
      "Sodium Citrate",
      "Arginine",
      "1,2-Hexanediol",
      "Ethylhexylglycerin",
      "Carbomer",
      "PEG-60 Hydrogenated Castor Oil",
      "Sodium Hyaluronate",
      "Natto Gum"
    ],
    "evidence": {
      "evidenceLevel": "B",
      "officialProductVerified": true,
      "currentOfficialProductVerified": true,
      "fullIngredientsVerified": true,
      "fullIngredientsMarket": "global_official",
      "domesticFormulaVerified": false,
      "concentrationDisclosure": "partially_disclosed",
      "purchaseLinkVerified": false,
      "priceVerified": false,
      "lastVerifiedAt": "2026-10-11",
      "sources": [
        {
          "sourceType": "official_global_product_page",
          "url": "https://wishtrend.com/products/mandelic-acid-gentle-exfoliating-toner"
        }
      ],
      "note": "현행 Mandelic Acid Gentle Exfoliating Toner150ml/22개 처방입니다. 공식 페이지가 직전120ml제품 대비 처방 동일·30ml 증량을 명시하므로 5% 만델산 공개량을 연결합니다. 2018년 초기20개 처방까지 동일하다고 확장하지 않습니다."
    },
    "activeIngredients": [
      {
        "name": "만델릭애씨드",
        "concentration": 5,
        "unit": "%",
        "concentrationVerified": true,
        "sourceType": "official_global_packaging_continuity_statement"
      },
      {
        "name": "판테놀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "병풀",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "히알루론산",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      },
      {
        "name": "베타글루칸",
        "concentration": null,
        "unit": "%",
        "concentrationVerified": false,
        "sourceType": "official_full_ingredient_list"
      }
    ],
    "skinTypes": [
      "건성",
      "중성"
    ],
    "description": "만델산 5% 공개량과 판테놀을 포함한 150ml 각질 관리 토너",
    "image": "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/vendor_inventory/0e35/5c88b0a83350961760875b2693c24519d4e416998bcc128ba0b9630d9b7a.jpg",
    "link": "https://wishtrend.com/products/mandelic-acid-gentle-exfoliating-toner",
    "sensitivitySafe": false,
    "beginnerFriendly": false,
    "seasons": [
      "spring",
      "autumn",
      "winter"
    ],
    "price": 0,
    "volume": "150ml",
    "shortReason": "피부결·각질 관리용 만델산 토너",
    "caution": [
      "민감하거나 장벽이 약한 상태에서는 먼저 소량 테스트하세요.",
      "처음에는 주 1~2회부터 시작하세요.",
      "다른 각질제거 성분과 같은 날 겹쳐 사용하지 마세요."
    ],
    "ratingTags": [
      "좁쌀",
      "피부결",
      "건성 각질관리"
    ],
    "usageType": "exfoliating_toner",
    "usageAmount": {
      "oily": "소량",
      "normal": "화장솜 또는 손바닥에 소량",
      "dry": "건조하지 않은 부위 위주로 소량"
    },
    "usage": {
      "when": "저녁 토너 단계",
      "howToUse": [
        "세안 후 물기를 정돈한 피부에 화장솜으로 부드럽게 바릅니다.",
        "처음에는 주 1회 정도로 시작해 피부 반응을 확인합니다."
      ],
      "caution": [
        "AHA 제품이므로 다른 각질 케어 제품과 같은 날 겹치지 않게 조절하세요.",
        "낮에 사용할 경우 자외선 차단제를 함께 사용하세요."
      ],
      "guidanceType": "internal_conservative_starting_frequency"
    },
    "careProfile": {
      "hydrationSupport": 3,
      "lightweightFit": 9,
      "soothingSupport": 2,
      "congestionSupport": 3,
      "barrierSupport": 1
    },
    "clinicalEvidence": {
      "sourceType": "brand_reported_human_study",
      "humanStudyAvailable": true,
      "independentEvidenceVerified": false,
      "studyFormulaMatchVerified": false,
      "studies": [
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "non_comedogenic_assessment",
          "result": {
            "label": "non_comedogenic_test_completed"
          },
          "sampleSize": 20,
          "duration": "4주",
          "studyPeriod": "2025-01-13~2025-02-14",
          "institute": "P&K Skin Research Center",
          "populationScope": "18~59세",
          "note": "면포 유발 가능성 평가 완료 기록입니다. 모든 사용자에게 여드름이 나지 않는다는 뜻은 아닙니다."
        },
        {
          "sourceType": "brand_reported_human_study",
          "endpoint": "sensitive_skin_primary_irritation",
          "result": {
            "label": "primary_irritation_test_completed"
          },
          "sampleSize": 33,
          "duration": "1회",
          "studyPeriod": "2019-08-05~2019-08-07",
          "institute": "Global Medical Research Center",
          "populationScope": "19~59세 민감 피부 대상",
          "note": "민감 피부 1차 자극 시험 완료 기록입니다."
        }
      ],
      "note": "현행 150ml 공식 페이지가 기존 120ml 대비 처방 동일성을 명시해 5% 만델산 공개량을 연결했습니다."
    },
    "catalogIdentity": {
      "previousName": "바이위시트렌드 만델릭 애씨드 5% 스킨 프렙 워터",
      "previousVolume": "120ml",
      "reviewedName": "바이위시트렌드 만델릭 애씨드 젠틀 엑스폴리에이팅 토너",
      "reviewedVolume": "150ml",
      "note": "현행 Mandelic Acid Gentle Exfoliating Toner150ml/22개 처방입니다. 공식 페이지가 직전120ml제품 대비 처방 동일·30ml 증량을 명시하므로 5% 만델산 공개량을 연결합니다. 2018년 초기20개 처방까지 동일하다고 확장하지 않습니다."
    },
    "catalogAudit": {
      "reviewedAt": "2026-10-11",
      "status": "reviewed",
      "formulaStatus": "global_official",
      "reviewScope": [
        "official_product_identity",
        "full_ingredient_list",
        "concentration_disclosure",
        "brand_reported_human_evidence",
        "internal_care_profile",
        "basic_usage_guidance"
      ],
      "careProfileSource": "internal_conservative_assessment",
      "careProfileNote": "추천 점수용 내부 보수 평가입니다. 브랜드 시험 수치나 임상 효능 등급으로 표시하지 않습니다.",
      "remainingGaps": [
        "domestic_formula_match",
        "purchase_link",
        "price"
      ]
    },
    "isAvailable": true
  },
{
  "id": 51,
  "name": "마녀공장 갈락 나이아신 3.0 에센스",
  "brand": "마녀공장",
  "category": "serum",
  "legacyLookupIds": ["lookup:manyo:1000000233"],
  "texture": "light",
  "concerns": [
    "tone",
    "fine_lines"
  ],
  "ingredients": [
    "갈락토미세스발효여과물",
    "나이아신아마이드",
    "글리세린",
    "판테놀",
    "아데노신",
    "세라마이드엔피"
  ],
  "fullIngredients": [
    "갈락토미세스발효여과물(81.9%)",
    "부틸렌글라이콜",
    "나이아신아마이드(4%)",
    "1,2-헥산다이올",
    "정제수",
    "펜틸렌글라이콜",
    "글리세린",
    "판테놀",
    "아데노신",
    "잔탄검",
    "소듐하이알루로네이트",
    "베타-글루칸",
    "에틸헥실글리세린",
    "아세틸글루코사민",
    "비사보롤",
    "코직애씨드",
    "토코페롤",
    "카프릴릭/카프릭트라이글리세라이드",
    "폴리글리세릴-10라우레이트",
    "하이드로제네이티드레시틴",
    "세라마이드엔피",
    "글루타티온",
    "하이알루로닉애씨드/폴리아이소프로필아크릴아마이드코폴리머",
    "소듐스테아로일글루타메이트"
  ],
  "activeIngredients": [
    {
      "name": "갈락토미세스발효여과물",
      "concentration": 81.9,
      "unit": "%",
      "concentrationVerified": true,
      "sourceType": "official_domestic_full_ingredient_list"
    },
    {
      "name": "나이아신아마이드",
      "concentration": 4,
      "unit": "%",
      "concentrationVerified": true,
      "sourceType": "official_domestic_full_ingredient_list"
    },
    {
      "name": "아데노신",
      "concentration": null,
      "unit": "%",
      "concentrationVerified": false,
      "sourceType": "official_domestic_full_ingredient_list"
    }
  ],
  "evidence": {
    "evidenceLevel": "B",
    "officialProductVerified": true,
    "currentOfficialProductVerified": true,
    "fullIngredientsVerified": true,
    "fullIngredientsMarket": "domestic_official",
    "domesticFormulaVerified": true,
    "concentrationDisclosure": "partially_disclosed",
    "purchaseLinkVerified": false,
    "priceVerified": false,
    "lastVerifiedAt": "2026-12-01",
    "sources": [
      {
        "sourceType": "official_domestic_product_page",
        "url": "https://m.manyo.co.kr/goods/goods_view.php?goodsNo=1000000233"
      },
      {
        "sourceType": "marketplace_listing_search_index",
        "url": "https://www.coupang.com/vp/products/9204072635"
      }
    ],
    "note": "현행 3.0 / 60ml 전성분 24개와 미백·주름개선 기능성 표시를 확인했습니다. 2.0 / 50ml 처방과 섞지 않습니다. 브랜드 인체시험 변화율을 임상 효능 등급이나 예상 개선량으로 저장하지 않았습니다. 쿠팡 검색 색인에서 동일 제품·용량을 확인했으며 실시간 재고·판매자별 진위·가격은 확인하지 않았습니다."
  },
  "functionalClaims": {
    "types": [
      "whitening",
      "wrinkle"
    ],
    "verification": "official_brand_label",
    "source": "https://m.manyo.co.kr/goods/goods_view.php?goodsNo=1000000233",
    "verifiedAt": "2026-12-01"
  },
  "catalogAudit": {
    "reviewedAt": "2026-12-01",
    "status": "recheck_hold",
    "formulaStatus": "domestic_official",
    "careProfileNote": "현행 국내 60ml 처방과 기능성 표시는 확인했어요. 동일 제형의 수분감 단계, 보습 지속과 마무리감의 근거가 부족해 추천 적합도는 보류했어요.",
    "remainingGaps": [
      "purchase_link",
      "price",
      "independent_clinical_efficacy",
      "hydration_and_finish_fit"
    ]
  },
  "recommendationScope": "addon_only",
  "description": "나이아신아마이드 4%와 아데노신을 포함한 미백·주름개선 기능성 에센스",
  "skinTypes": [
    "중성",
    "복합성",
    "수부지",
    "지성"
  ],
  "image": "/products/manyo-galac-niacin-3.png",
  "link": "",
  "price": null,
  "volume": "60ml",
  "sensitivitySafe": false,
  "beginnerFriendly": false,
  "isAvailable": true,
  "shortReason": "피부톤·잔주름을 위한 선택형 기능성 후보",
  "caution": [
    "발효 원료·나이아신아마이드 등 개별 성분의 자극·알레르기 반응은 개인차가 있어요.",
    "눈가와 상처 부위를 피하고, 붉어짐·부기·가려움이 생기면 중단해요.",
    "염증성 여드름이나 모낭염 치료용으로 안내하지 않아요."
  ],
  "usage": {
    "when": "에센스·세럼 단계",
    "howToUse": [
      "처음에는 작은 부위에 소량으로 반응을 확인해요.",
      "적당량을 피부 결에 따라 고르게 펴 바르고 가볍게 흡수시켜요.",
      "건조함이 남으면 잘 맞는 보습제를 사용하고 낮에는 자외선 차단을 유지해요."
    ],
    "caution": [
      "같은 목적의 나이아신아마이드 세럼을 새로 여러 개 겹치지 않아요."
    ]
  },
  "marketplaceListing": {
    "provider": "coupang",
    "url": "https://www.coupang.com/vp/products/9204072635",
    "productName": "마녀공장 갈락 나이아신 3.0 에센스",
    "volume": "60ml",
    "verification": "search_index_identity_match",
    "checkedAt": "2026-11-08",
    "liveStockVerified": false
  }
},
  ...catalogExpansion,
  ...qualifyCatalogProducts(catalogRecommendationApprovals, qualificationListings(routineLookupProducts, routineLookupExpansion, retailRoutineLookup, listedFormulaSources), verifiedRoutineFormulas, catalogQualificationEvidence),
];
