import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedIngredients = [
  "정제수", "글리세린", "판테놀", "프로판다이올", "카프릴릭/카프릭트라이글리세라이드",
  "나이아신아마이드", "펜틸렌글라이콜", "1,2-헥산다이올", "세테아릴알코올", "세테아릴올리베이트",
  "타피오카전분", "소듐하이알루로네이트", "하이드롤라이즈드콜라겐", "해마토코쿠스 플루비알리스추출물", "아텔로콜라겐",
  "로즈마리잎추출물", "다이메티콘", "솔비탄올리베이트", "글리세릴스테아레이트", "트로메타민",
  "팔미틱애씨드", "스테아릭애씨드", "에틸헥실글리세린", "아데노신", "폴리락틱애씨드(166,667ppb)",
  "에피갈로카테킨갈레이트", "토코페롤", "레스베라트롤", "아스타잔틴", "부틸렌글라이콜",
  "아세틸헥사펩타이드-8", "아스코빅애씨드폴리펩타이드", "아세틸옥타펩타이드-3", "아세틸테트라펩타이드-2", "아세틸테트라펩타이드-3",
  "아세틸펜타펩타이드-5", "아세틸테트라펩타이드-9", "카르노신", "카퍼트라이펩타이드-1", "노나펩타이드-1",
  "팔미토일펜타펩타이드-4", "팔미토일트라이펩타이드-1", "팔미토일트라이펩타이드-5", "카보머", "잔탄검"
];

test("publishes the reviewed domestic 30ml Juvelook Advanced cream under its own ID", () => {
  const id = "listed:69452e0d1efa0e8c7ce62cb1";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    brand: "쥬베룩",
    category: "moisturizer",
    volume: "30ml",
    sourceProductId: "31",
    listingOnly: true,
    formulaVerified: false
  });
  expect(getRoutineLookupProduct("listed:5d11887371fba9d32201a179").id).not.toBe(id);
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({ category: "moisturizer", volume: "30ml", sourceUrl: product.listingUrl });
  expect(formula.ingredients).toEqual(reviewedIngredients);
  expect(getRankedProductCandidates("moisturizer", 20).map(candidate => candidate.id)).not.toContain(id);
});
