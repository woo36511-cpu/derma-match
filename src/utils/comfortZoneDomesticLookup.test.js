import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    id: "listed:a86557dc3aec24ddc7934def",
    name: "컴포트존 에센셜 밀크",
    category: "cleanser",
    volume: "200ml",
    sourceProductId: "59",
    listingUrl: "https://comfortzone.kr/product/%EC%97%90%EC%84%BC%EC%85%9C-%EB%B0%80%ED%81%AC-200ml/59/category/24/display/1/"
  },
  {
    id: "listed:cb28c2b70f5b20334be2c564",
    name: "컴포트존 액티브 퓨어니스 플루이드",
    category: "moisturizer",
    volume: "30ml",
    sourceProductId: "137",
    listingUrl: "https://comfortzone.kr/product/%EC%95%A1%ED%8B%B0%EB%B8%8C-%ED%93%A8%EC%96%B4%EB%8B%88%EC%8A%A4-%ED%94%8C%EB%A3%A8%EC%9D%B4%EB%93%9C-30ml/137/category/24/display/1/"
  }
];

test.each(cases)("keeps the current domestic Comfort Zone product searchable without recommendation: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({
    ...expected,
    brand: "컴포트존",
    listingOnly: true,
    formulaVerified: false
  });
  expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [product.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(product.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});


test.each([
  ["listed:0387272ad9f4eead526becf4", "cleanser", "프로 스킨 배리어 클렌저"],
  ["listed:fb9695bb6e69aadb438c8e86", "moisturizer", "리스트럭춰링 유스 크림"]
])("preserves saved lookup for out-of-scope listing %s", (id, category, query) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(searchRoutineProducts(query, 20, false, [category]).matches).not.toContain(product);
  expect(exactRoutineLookupProducts(product.name, category)).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("keeps the officially designated Sothys home-care listing searchable", () => {
  const product = getRoutineLookupProduct("listed:52509e47f53a60764bf7de89");
  expect(product).toMatchObject({ category: "serum" });
  expect(searchRoutineProducts("소티스 70주년 기념 모이스춰라이징 앰플", 20, false, ["serum"]).matches).toContain(product);
});
