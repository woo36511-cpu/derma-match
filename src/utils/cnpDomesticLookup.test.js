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

  expect(formula).toEqual(expectedFormula);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("preserves existing CNP retailer IDs and both Deep Cleansing Perfecta purchase sizes", () => {
  expect(getRoutineLookupProduct("listed:f35dbcc53d0b6d28c81f56ef").id).toBe("listed:f35dbcc53d0b6d28c81f56ef");
  expect(exactRoutineLookupProducts("차앤박 딥 클렌징 퍼펙타", "cleanser")
    .map(product => product.volume)).toEqual(expect.arrayContaining(["150ml", "300ml"]));
});
