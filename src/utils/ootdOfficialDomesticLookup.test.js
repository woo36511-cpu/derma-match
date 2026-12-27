import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "OOTD 그린 플럼 약산성 클렌징젤",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "18",
    "listingUrl": "https://ootdbeauty.kr/product/%EA%B7%B8%EB%A6%B0-%ED%94%8C%EB%9F%BC-%EC%95%BD%EC%82%B0%EC%84%B1-%ED%81%B4%EB%A0%8C%EC%A7%95%EC%A0%A4-200ml/18/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:fe9c3aca09dc398c63181cac"
  },
  {
    "name": "OOTD 어성초 포어 폼 클렌저",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "133",
    "listingUrl": "https://ootdbeauty.kr/product/%EC%96%B4%EC%84%B1%EC%B4%88-%ED%8F%AC%EC%96%B4-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80-200ml/133/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:03dd9b06908567b0402d8647"
  },
  {
    "name": "OOTD 콜라겐 플럼핑 토너",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "toner",
    "volume": "250ml",
    "sourceProductId": "39",
    "listingUrl": "https://ootdbeauty.kr/product/%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%94%8C%EB%9F%BC%ED%95%91-%ED%86%A0%EB%84%88-250ml/39/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:24b5fe8b3d1b2670ae89fe3e"
  },
  {
    "name": "OOTD 비타씨 나이아신아마이드 다크 스팟 앰플",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "307",
    "listingUrl": "https://ootdbeauty.kr/product/new-%EB%B9%84%ED%83%80%EC%94%A8-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-%EB%8B%A4%ED%81%AC-%EC%8A%A4%ED%8C%9F-%EC%95%B0%ED%94%8C-50ml/307/category/55/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:13ee47fb5a75eedeb56684da"
  },
  {
    "name": "OOTD 링클 리프트 인텐시브 모이스처 콜라겐 펩타이드 캡슐 크림",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "290",
    "listingUrl": "https://ootdbeauty.kr/product/new-%EB%A7%81%ED%81%B4-%EB%A6%AC%ED%94%84%ED%8A%B8-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%8E%A9%ED%83%80%EC%9D%B4%EB%93%9C-%EC%BA%A1%EC%8A%90-%ED%81%AC%EB%A6%BC-50ml/290/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:9d58ef22a48e20f64e3d3930"
  }
];

test.each(listings)("searches, filters, and restores $name", listing => {
  const item = getRoutineLookupProduct(listing.id);
  const category = listing.category;
  const query = `${listing.name} ${listing.volume}`;
  const otherCategory = category === "toner" ? "cleanser" : "toner";
  expect(item).toMatchObject(listing);
  expect(item.id).toBe(`listed:${createHash("sha256").update(item.listingUrl).digest("hex").slice(0, 24)}`);
  expect(exactRoutineLookupProducts(query, category)).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [otherCategory]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const expectedFormulaHash = item.id === "listed:03dd9b06908567b0402d8647"
    ? "44a68fd3889b82c334d2ef891f82c0eef7ba5fad17f5f98a22794db44fb39794"
    : null;
  const formula = readOfficialFormula(null, item);
  const actualFormulaHash = formula
    ? createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")
    : null;
  expect(actualFormulaHash).toBe(expectedFormulaHash);
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

test("retains the existing OOTD retail search identity", () => {
  expect(getRoutineLookupProduct("listed:17ca6421228c396136bbca23")).toMatchObject({ brand: "OOTD" });
});
