import { createHash } from "crypto";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import recheckArchive from "../data/formulaRecheckArchive.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedFormulas = {
  "listed:1aef618752cbac812a68cdea": [
    "정제수", "다이프로필렌글라이콜", "1,2-헥산다이올", "글리세린", "나이아신아마이드", "트라넥사믹애씨드",
    "판테놀", "프로테아제", "사이아노코발아민", "소듐디엔에이", "부틸렌글라이콜", "트라이소듐이디티에이",
    "잔탄검", "병풀잎추출물", "다이포타슘글리시리제이트", "소듐하이알루로네이트", "스페인감초뿌리추출물"
  ],
  "listed:80a778ed0ecd05501506e24c": [
    "정제수", "글루코노락톤", "프로판다이올", "알지닌", "다이에톡시에틸석시네이트", "판테놀", "부틸렌글라이콜",
    "글리세린", "잔탄검", "알란토인", "폴리글리세릴-10라우레이트", "폴리글리세릴-10미리스테이트", "구름버섯추출물",
    "폴리글루타믹애씨드", "동충하초추출물", "1,2-헥산다이올", "시트릭애씨드", "펜틸렌글라이콜", "우레아",
    "소듐하이드록사이드", "말토스", "프룩토오스", "소듐하이알루로네이트", "센티드제라늄꽃오일", "베타-글루칸",
    "트레할로오스", "소듐피씨에이", "소듐락테이트", "소듐클로라이드", "소듐시트레이트", "글루코오스",
    "소듐벤조에이트", "포타슘솔베이트", "다이소듐이디티에이", "시트로넬올", "제라니올"
  ],
  "listed:5ab78c0973bbb47da4e10560": [
    "정제수", "글리세린", "라우릴하이드록시설테인", "포타슘코코일글리시네이트(6%)*", "코코-글루코사이드",
    "아크릴레이트코폴리머", "1,2-헥산다이올", "소듐클로라이드", "소듐메틸코코일타우레이트", "소듐벤조에이트",
    "에틸헥실글리세린", "트로메타민", "센티드제라늄꽃오일", "부틸렌글라이콜", "다이소듐이디티에이",
    "프로폴리스추출물(20ppm)", "시트로넬올", "제라니올", "리날룰"
  ],
  "listed:04e414bd4bd8cd3eb1e85eb2": [
    "정제수",
    "다이메티콘",
    "아이소프로필미리스테이트",
    "메틸트라이메티콘",
    "다이프로필렌글라이콜",
    "올리브오일피이지-7에스터",
    "피이지-60하이드로제네이티드캐스터오일",
    "부틸렌글라이콜",
    "1,2-헥산다이올",
    "피이지-7글리세릴코코에이트",
    "알지닌",
    "카프릴릴글라이콜",
    "카보머",
    "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
    "알란토인",
    "하이드록시에틸셀룰로오스",
    "다이포타슘글리시리제이트",
    "향료",
    "라벤더꽃추출물",
    "사과수",
    "마시멜로뿌리추출물",
    "바질꽃/잎추출물",
    "약모밀추출물",
    "파파야열매추출물",
    "쇠비름추출물",
    "캐모마일꽃추출물",
    "회향열매추출물",
    "로즈마리잎추출물",
    "자작나무수액",
    "바이오틴",
    "더덕뿌리추출물",
    "무화과추출물",
    "레몬밤잎추출물",
    "석류추출물",
    "다이소듐포스페이트",
    "폴리솔베이트60",
    "소듐포스페이트",
    "리모넨",
    "리날룰"
  ],
  "listed:4b7ca304747c3c17d2b95a9f": [
    "정제수",
    "다이메티콘",
    "아이소프로필미리스테이트",
    "메틸트라이메티콘",
    "다이프로필렌글라이콜",
    "올리브오일피이지-7에스터",
    "피이지-60하이드로제네이티드캐스터오일",
    "부틸렌글라이콜",
    "1,2-헥산다이올",
    "피이지-7글리세릴코코에이트",
    "알지닌",
    "카프릴릴글라이콜",
    "카보머",
    "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
    "알란토인",
    "하이드록시에틸셀룰로오스",
    "다이포타슘글리시리제이트",
    "향료",
    "라벤더꽃추출물",
    "사과수",
    "마시멜로뿌리추출물",
    "바질꽃/잎추출물",
    "약모밀추출물",
    "파파야열매추출물",
    "쇠비름추출물",
    "캐모마일꽃추출물",
    "회향열매추출물",
    "로즈마리잎추출물",
    "자작나무수액",
    "바이오틴",
    "더덕뿌리추출물",
    "무화과추출물",
    "레몬밤잎추출물",
    "석류추출물",
    "다이소듐포스페이트",
    "폴리솔베이트60",
    "소듐포스페이트",
    "리모넨",
    "리날룰"
  ],
  "listed:c6a1ebe0d2d371d742e35bed": [
    "옥수수전분",
    "소듐코코일이세티오네이트",
    "소듐라우로일글루타메이트",
    "다이글리세린",
    "소듐코코일글라이시네이트",
    "알란토인",
    "센티드제라늄꽃오일",
    "말토덱스트린",
    "마이크로크리스탈린셀룰로오스",
    "카프릴릴글라이콜",
    "파파인",
    "다이포타슘글리시리제이트",
    "글루코노락톤",
    "셀룰로오스검",
    "황색산화철",
    "부틸렌글라이콜",
    "정제수",
    "시트릭애씨드",
    "프로폴리스추출물(1.97ppm)",
    "시트로넬올",
    "제라니올",
    "리날룰"
  ],
  "listed:8cf76bf9dc99c1bb74ebeef9": [
    "정제수",
    "부틸렌글라이콜",
    "글리세린",
    "소듐아스코빌포스페이트(30,000ppm)",
    "나이아신아마이드(20,000ppm)",
    "아스코빌글루코사이드(20,000ppm)",
    "1,2-헥산다이올",
    "판테놀",
    "띠뿌리추출물",
    "잔탄검",
    "펜틸렌글라이콜",
    "폴리솔베이트20",
    "알란토인",
    "도둑놈의지팡이뿌리추출물",
    "소듐하이알루로네이트",
    "트라이소듐이디티에이",
    "하이드록시페닐프로파미도벤조익애씨드",
    "베타-글루칸",
    "센티드제라늄꽃오일",
    "황련뿌리추출물",
    "트록세루틴",
    "카프릴릴글라이콜",
    "카보머",
    "알지닌",
    "소듐시트레이트",
    "글루타믹애씨드",
    "시트릭애씨드",
    "약모밀추출물",
    "프룩토오스",
    "우레아",
    "소듐하이드록사이드",
    "은행추출물",
    "글루타티온(10ppm)",
    "더덕뿌리추출물",
    "무화과추출물",
    "말토스",
    "레몬밤잎추출물",
    "석류추출물",
    "소듐클로라이드",
    "소듐락테이트",
    "소듐피씨에이",
    "트레할로오스",
    "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
    "아스코빌팔미테이트",
    "페룰릭애씨드",
    "마데카소사이드",
    "토코페롤",
    "돌콩오일",
    "글루코오스",
    "바이오틴",
    "레시틴",
    "다이소듐이디티에이",
    "시트로넬올",
    "제라니올"
  ],
  "listed:ec9bd1abb64129783da015cc": [
    "정제수",
    "부틸렌글라이콜",
    "2,3-부탄다이올",
    "메틸프로판다이올",
    "나이아신아마이드",
    "판테놀",
    "1,2-헥산다이올",
    "베타인",
    "트레할로오스",
    "글리세린",
    "도둑놈의지팡이뿌리추출물",
    "사코신",
    "락토바실러스/콩발효추출물",
    "폴리글리세릴-10스테아레이트",
    "알란토인",
    "폴리아크릴레이트크로스폴리머-6",
    "프로폴리스추출물(1000 ppm)",
    "트록세루틴",
    "잔탄검",
    "펜틸렌글라이콜",
    "효모/감자추출물발효여과물",
    "폴리글리세릴-10올리에이트",
    "다이메티콘",
    "효모/보리씨발효여과물",
    "알지닌",
    "소듐하이알루로네이트",
    "시트릭애씨드",
    "다이프로필렌글라이콜",
    "세린",
    "카르니틴",
    "알지닌/라이신폴리펩타이드",
    "트라이소듐이디티에이",
    "하이드로제네이티드레시틴",
    "센티드제라늄꽃오일",
    "폴리글루타믹애씨드",
    "살리실릭애씨드",
    "소듐시트레이트",
    "하이드록시페닐프로파미도벤조익애씨드",
    "석시닉애씨드",
    "글루타믹애씨드",
    "클로로제닉애씨드",
    "아스코빌팔미테이트",
    "황련뿌리추출물",
    "약모밀추출물",
    "소르빅애씨드",
    "은행추출물",
    "마데카소사이드",
    "시트로넬올",
    "제라니올",
    "리날룰"
  ],
  "listed:ad6a9dc97bb5f6f6a1364c94": [
    "정제수",
    "글리세린",
    "사이클로헥사실록세인",
    "하이드로제네이티드폴리데센",
    "1,2-헥산다이올",
    "나이아신아마이드",
    "다이프로필렌글라이콜",
    "마카다미아씨오일",
    "비스-피이지-15메틸에터다이메티콘",
    "트라이에틸헥사노인",
    "스테아릴알코올",
    "글리세릴스테아레이트",
    "피이지-40스테아레이트",
    "펜타에리스리틸테트라에틸헥사노에이트",
    "푸른연꽃수",
    "세테아릴알코올",
    "다이메티콘",
    "솔비탄스테아레이트",
    "판테놀",
    "하이드록시에틸피페라진에탄설포닉애씨드",
    "우레아",
    "스테아릭애씨드",
    "트로메타민",
    "소듐하이알루로네이트(2,515ppm)",
    "하이알루로닉애씨드(2,500.05ppm)",
    "피이지-100스테아레이트",
    "세테아릴올리베이트",
    "솔비탄올리베이트",
    "하이드로제네이티드레시틴",
    "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
    "다이메티콘/비닐다이메티콘크로스폴리머",
    "카보머",
    "글라이코실트레할로오스",
    "하이드로제네이티드스타치하이드롤리세이트",
    "잔탄검",
    "아데노신",
    "향료",
    "트라이소듐이디티에이",
    "프로판다이올",
    "소듐하이알루로네이트크로스폴리머(50ppm)",
    "하이드롤라이즈드글라이코사미노글리칸",
    "벤질글라이콜",
    "하이드롤라이즈드하이알루로닉애씨드(2.5ppm)",
    "하이드록시프로필트라이모늄하이알루로네이트(1ppm)",
    "소듐아세틸레이티드하이알루로네이트(1ppm)",
    "에틸헥실글리세린",
    "하이드롤라이즈드콜라겐",
    "라즈베리케톤",
    "아세틸테트라펩타이드-9"
  ],
  "listed:7dc0cac04711c06231fd0f74": [
    "정제수",
    "프로판다이올",
    "글리세린",
    "2,3-부탄다이올",
    "나이아신아마이드",
    "판테놀",
    "코코-카프릴레이트/카프레이트",
    "1,2-헥산다이올",
    "운데케인",
    "다이프로필렌글라이콜",
    "베타-카로틴",
    "토코페롤",
    "쿼세틴",
    "4-터피네올",
    "피토스테롤",
    "일본목련나무껍질추출물",
    "육두구추출물",
    "당근추출물",
    "포트마리골드꽃추출물",
    "병풀추출물",
    "마트리카리아꽃추출물",
    "당아욱꽃추출물",
    "바질추출물",
    "비니거",
    "알로에베라잎즙",
    "알로에베라잎폴리사카라이드",
    "카르니틴",
    "석시닉애씨드",
    "살리실릭애씨드",
    "다이포타슘글리시리제이트",
    "마데카소사이드",
    "시로미열매즙",
    "알란토인",
    "베타-글루칸",
    "다이카프릴릴에터",
    "다이카프릴릴카보네이트",
    "트로메타민",
    "카프릴릭/카프릭트라이글리세라이드",
    "폴리메틸실세스퀴옥세인",
    "네오펜틸글라이콜다이카프레이트",
    "트라이데케인",
    "펜타에리스리틸테트라에틸헥사노에이트",
    "펜타에리스리틸테트라아이소스테아레이트",
    "폴리아크릴레이트크로스폴리머-6",
    "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
    "해바라기씨오일",
    "잔탄검",
    "트라이소듐이디티에이",
    "부틸렌글라이콜",
    "당근씨오일",
    "포타슘솔베이트",
    "베티버뿌리오일",
    "로즈마리잎오일"
  ]
};

const expectedListings = [
  {
    "id": "listed:1aef618752cbac812a68cdea",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "1794"
  },
  {
    "id": "listed:80a778ed0ecd05501506e24c",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "1995"
  },
  {
    "id": "listed:5ab78c0973bbb47da4e10560",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "931"
  },
  {
    "id": "listed:04e414bd4bd8cd3eb1e85eb2",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "917"
  },
  {
    "id": "listed:4b7ca304747c3c17d2b95a9f",
    "category": "cleanser",
    "volume": "300ml",
    "sourceProductId": "918"
  },
  {
    "id": "listed:c6a1ebe0d2d371d742e35bed",
    "category": "cleanser",
    "volume": "70g",
    "sourceProductId": "1788"
  },
  {
    "id": "listed:8cf76bf9dc99c1bb74ebeef9",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "1513"
  },
  {
    "id": "listed:ec9bd1abb64129783da015cc",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "1722"
  },
  {
    "id": "listed:ad6a9dc97bb5f6f6a1364c94",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "1055"
  },
  {
    "id": "listed:e92115b2f2180f546eac41ea",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "2045"
  },
  {
    "id": "listed:7dc0cac04711c06231fd0f74",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "1221"
  }
];

// A fresh identity hold must not publish the prior declaration. Preserve and
// replay the exact historical assertion separately, as for other archive holds.
function assertCnp1995HistoricalHold(product, expectedFormula) {
  const id = "listed:80a778ed0ecd05501506e24c";
  const evidenceHash = "4d8b2a772c9795d90b5cfd8c7d4ba8474ea29b29f903cc297687ca9fa20ed6b1";
  const archived = recheckArchive.products[id];
  expect(product).toMatchObject({ id, sourceProductId: "1995", category: "toner", volume: "100ml" });
  expect(archived).toMatchObject({ eligibility: "review_only", currentlyActive: false });
  expect(archived.latestRecheck).toMatchObject({
    reason: "full_formula_or_identity_unconfirmed",
    failureReason: "identity_fields_mismatch",
    retryAction: "reverify_current_label",
    previousEvidenceHash: evidenceHash,
    sourceUrl: product.listingUrl,
  });
  expect(Date.parse(archived.latestRecheck.attemptedAt)).toBeGreaterThanOrEqual(Date.parse("2027-01-02T06:38:12.499Z"));
  const historical = archived.versions[evidenceHash].previousVerified;
  expect(historical).toMatchObject({
    name: product.name, category: "toner", volume: "100ml", sourceUrl: product.listingUrl,
    evidenceUrl: product.listingUrl, checkedAt: "2026-12-20T19:47:00Z", hydrationSignal: true,
  });
  expect(historical.ingredients).toHaveLength(36);
  expect(createHash("sha256").update(JSON.stringify(historical)).digest("hex")).toBe(evidenceHash);
  expect(Object.hasOwn(publishedFormulas, id)).toBe(false);
  expect(readOfficialFormula(null, product)).toBeNull();
  publishedFormulas[id] = historical;
  let replayed;
  try {
    replayed = readOfficialFormula(null, product, Date.parse(historical.checkedAt));
  } finally {
    delete publishedFormulas[id];
  }
  expect(replayed).toBe(historical);
  expect(replayed).toEqual(expectedFormula);
  expect(readOfficialFormula(null, product)).toBeNull();
  return null;
}

test.each(expectedListings)("keeps CNP SKU $sourceProductId searchable without recommendation approval", ({ id, category, volume, sourceProductId }) => {
  const product = getRoutineLookupProduct(id);
  const query = `${product.name} ${volume}`;

  expect(product).toMatchObject({ id, brand: "차앤박", category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  const expectedIngredients = reviewedFormulas[id];
  const expectedFormula = expectedIngredients
    ? expect.objectContaining({ category, volume, sourceUrl: product.listingUrl, ingredients: expectedIngredients })
    : null;

  const publicationExpectation = id === "listed:80a778ed0ecd05501506e24c" && formula === null
    ? assertCnp1995HistoricalHold(product, expectedFormula)
    : expectedFormula;
  expect(formula).toEqual(publicationExpectation);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("preserves existing CNP retailer IDs and both Deep Cleansing Perfecta purchase sizes", () => {
  expect(getRoutineLookupProduct("listed:f35dbcc53d0b6d28c81f56ef").id).toBe("listed:f35dbcc53d0b6d28c81f56ef");
  expect(exactRoutineLookupProducts("차앤박 딥 클렌징 퍼펙타", "cleanser")
    .map(product => product.volume)).toEqual(expect.arrayContaining(["150ml", "300ml"]));
});
