import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listing = {
  "id": "listed:b6f3ff402f3e43da014f3839",
  "name": "클라뷰 화이트 펄세이션 리바이탈라이징 펄 트리트먼트 토너",
  "brand": "클라뷰",
  "brandAlias": "KLAVUU",
  "category": "toner",
  "volume": "140ml",
  "sourceProductId": "889",
  "listingUrl": "https://klavuu.com/product/%ED%99%94%EC%9D%B4%ED%8A%B8-%ED%8E%84%EC%84%B8%EC%9D%B4%EC%85%98-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88%EB%9D%BC%EC%9D%B4%EC%A7%95-%ED%8E%84-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%ED%86%A0%EB%84%88-140ml/889/category/438/display/1/",
  "listingOnly": true,
  "formulaVerified": false
};

test("preserves KLAVUU toner search and routine access without recommendation approval", () => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
