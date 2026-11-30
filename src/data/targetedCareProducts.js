import { products } from "./products";

// Separate concern products from the starter catalog so exfoliants never fill a basic slot.
export const blackheadCosmetics = [
  {
    type: "씻어내는 화장품 · 살리실산 세안제",
    volume: "150ml",
    name: "코스알엑스 살리실산 데일리 젠틀 클렌저",
    marketplaceListing: {
      provider: "coupang", productName: "코스알엑스 살리실산 데일리 젠틀 클렌저", volume: "150ml",
      url: "https://www.coupang.com/vp/products/8539570028", verification: "search_index_identity_match",
    },
    image: "https://ecimg.cafe24img.com/pg3307b33863671083/cosrxinc2026/web/product/medium/20261023/8c5df8754af8e5b250ffff359bc41ac1.png",
    guidance: "세안제 형태를 원할 때. 기존 세안제와 연달아 쓰는 대신 이 제품을 쓰는 날에는 세안제를 대체하는 선택지예요.",
    source: "https://www.cosrx.co.kr/product/살리실산-데일리-젠틀-클렌저-150ml/162/category/77/display/1/",
  },
  {
    type: "바르고 두는 화장품 · AHA/BHA 토너",
    name: "코스알엑스 AHA/BHA 클래리파잉 트리트먼트 토너",
    image: "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492q90trim/image/retail/images/80755316256044-ba3f756a-81ac-4183-85bb-9a14b24708f5.jpg",
    guidance: "글라이콜릭애씨드·베타인살리실레이트가 든 토너예요. 각질 관리용 토너로 한 가지만 골라요.",
    source: "https://cosrx.co.kr/m/product_detail.html?brand_uid=191",
  },
  {
    type: "바르고 두는 화장품 · BHA 리퀴드",
    name: "코스알엑스 BHA 블랙헤드 파워 리퀴드",
    image: "https://thumbnail13.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/e9fb/8effc1bb3005666fa6c031616cf281e7c20366f39bfbaeb2cf70c764ddae.jpg",
    guidance: "베타인살리실레이트를 담은 국내 화장품이에요. 살리실산 2% 일반의약품과 성분 표시 및 용도가 달라요.",
    source: "https://www.cosrx.co.kr/m/product_detail.html?brand_uid=1173596",
  },
];

const salicylicAcidOtc = {
  name: "클리어틴외용액 2%",
  ingredients: "살리실산 2%",
  indication: "붉거나 아프지 않은 검은 면포가 신경 쓰일 때 써볼 수 있는 여드름 치료제예요.",
  caution: "붉거나 자극이 있는 부위, 감염·염증 부위, 눈가와 점막에는 쓰지 않아요. 성분 과민증·당뇨병·혈액순환장애가 있는 사람은 사용할 수 없어요. 임신·수유 중이거나 약·화장품에 알레르기 병력이 있다면 혼자 시작하지 마세요.",
  image: "/otc/clearteen.jpg",
  source: "https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=201306847",
  sourceLabel: "클리어틴 허가사항 보기",
};

export const pharmacyOptions = {
  blackheads: salicylicAcidOtc,
  closedBumps: { ...salicylicAcidOtc, indication: "붉거나 아프지 않은 하얀 면포가 신경 쓰일 때 고려할 수 있는 여드름 치료제예요." },
  breakouts: {
    name: "애크논크림",
    ingredients: "이부프로펜피코놀 30 mg/g · 이소프로필메틸페놀 10 mg/g",
    indication: "작고 붉은 뾰루지가 몇 개 올라왔을 때 해당 부위에만 써볼 수 있는 일반의약품이에요. 깊은 덩이나 넓게 번지는 붓기, 종류가 불명확한 돌기에는 이 안내를 적용하지 않아요.",
    caution: "눈 주위, 상처나 진물이 있는 부위, 턱 전체에 넓게 바르지 않아요. 성분에 알레르기가 있거나 임신 3기에는 사용하지 마세요. 임신 1·2기, 치료 중이거나 약·화장품 알레르기 병력이 있다면 혼자 시작하지 마세요.",
    image: "/otc/acnon.png",
    source: "https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=201901721",
  },
};

export const sunscreenOption = {
  type: "자외선 차단제 · 화장품",
  name: "라운드랩 자작나무 수분 선크림",
  volume: "50ml",
  image: "https://www.roundlab.co.kr/web/product/medium/202511/bbe64ecbaa73ee13599f02c8f2cbf761.jpg",
  guidance: "아침 자외선 차단용 SPF 50+ PA++++ 제품이에요. 구주소나무잎오일과 캐모마일꽃오일에 반응한 적이 있다면 성분을 확인해요.",
  source: "https://roundlab.co.kr/product/자작나무-수분-선크림-50ml/138/",
  sunProtection: { spf: "50+", pa: "++++" },
  fullIngredients: [
    "정제수", "다이부틸아디페이트", "프로판다이올", "디에칠아미노하이드록시벤조일헥실벤조에이트",
    "폴리메틸실세스퀴옥세인", "에칠헥실트리아존", "나이아신아마이드", "메칠렌비스-벤조트리아졸릴테트라메칠부틸페놀",
    "코코-카프릴레이트/카프레이트", "카프릴릴메티콘", "디에칠헥실부타미도트리아존", "글리세린",
    "1,2-헥산다이올", "부틸렌글라이콜", "자작나무수액(1,425ppm)", "소듐하이알루로네이트",
    "하이알루로닉애씨드", "글리세릴글루코사이드", "다이포타슘글리시리제이트", "알란토인", "쇠비름추출물",
    "개똥쑥추출물", "구주소나무잎오일", "캐모마일꽃오일", "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
    "소듐스테아로일글루타메이트", "폴리아크릴레이트크로스폴리머-6", "에틸헥실글리세린", "아스코빅애씨드",
    "아데노신", "펜틸렌글라이콜", "베헤닐알코올", "폴리C10-30알킬아크릴레이트",
    "폴리글리세릴-3메틸글루코오스다이스테아레이트", "데실글루코사이드", "트로메타민", "잔탄검", "t-부틸알코올",
    "토코페롤", "카보머",
  ],
  evidence: {
    officialProductVerified: true,
    domesticFormulaVerified: true,
    fullIngredientsVerified: true,
    lastVerifiedAt: "2026-12-01",
    sources: [
      { sourceType: "official_domestic_product_page", url: "https://roundlab.co.kr/product/detail.html?product_no=138" },
      { sourceType: "official_product_label", url: "https://ai.esmplus.com/roundlab/LOCAL/B/LSC_B/LSC_B_03.jpg" },
      { sourceType: "official_brand_test_summary", url: "https://roundlab.co.kr/article/press/8/3087/" },
    ],
  },
  caution: ["구주소나무잎오일 또는 캐모마일꽃오일에 반응한 적이 있다면 전성분을 확인하세요."],
};

export const getConcernPurchaseProduct = product => {
  const match = products.find(candidate => candidate.name === product.name);
  return match ? { ...match, source: product.source } : product;
};
