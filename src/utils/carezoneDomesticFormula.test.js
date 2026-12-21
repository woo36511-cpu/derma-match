import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const expected = {
  id: "listed:c9c67c4b51c6fea7777dc2c8",
  name: "케어존 리큐어 노르데나우 시카 토너",
  category: "toner",
  volume: "490ml",
  sourceProductId: "A000000200229",
  ingredients: [
    "정제수", "다이프로필렌글라이콜", "1,2-헥산다이올", "글리세린", "메틸글루세스-20", "판테놀",
    "다이포타슘글리시리제이트", "글리시레티닉애씨드", "스페인감초뿌리추출물", "병풀잎추출물",
    "부틸렌글라이콜", "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머", "트라이소듐이디티에이",
    "트로메타민", "잔탄검", "소듐하이알루로네이트"
  ]
};

test("keeps the domestic CAREZONE toner searchable with its reviewed formula", () => {
  const product = getRoutineLookupProduct(expected.id);
  const query = product.name + " " + product.volume;

  expect(product).toMatchObject({
    id: expected.id,
    name: expected.name,
    brand: "케어존",
    category: expected.category,
    volume: expected.volume,
    sourceProductId: expected.sourceProductId,
    listingOnly: true,
    formulaVerified: false
  });
  expect(exactRoutineLookupProducts(query, expected.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [expected.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(expect.objectContaining({
    category: expected.category,
    volume: expected.volume,
    sourceUrl: product.listingUrl,
    ingredients: expected.ingredients
  }));
  expect(getRankedProductCandidates(expected.category, 20).map(candidate => candidate.id))
    .not.toContain(expected.id);
});
