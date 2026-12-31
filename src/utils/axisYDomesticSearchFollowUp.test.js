import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:94d3e26995bfed56a6c73257",
    "name": "엑시스와이 선데이 모닝 리프레싱 클렌징 폼",
    "category": "cleanser",
    "sourceProductId": "56",
    "listingUrl": "https://www.axis-y.co.kr/product/%EC%84%A0%EB%8D%B0%EC%9D%B4-%EB%AA%A8%EB%8B%9D-%EB%A6%AC%ED%94%84%EB%A0%88%EC%8B%B1-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8F%BC-120ml/56/category/24/display/1/",
    "brand": "엑시스와이",
    "brandAlias": "AXIS-Y",
    "volume": "120ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3ece0d2bd67c03c9c2e2818a",
    "name": "엑시스와이 데일리 퓨리파잉 트리트먼트 토너",
    "category": "toner",
    "sourceProductId": "45",
    "listingUrl": "https://www.axis-y.co.kr/product/%EB%8D%B0%EC%9D%BC%EB%A6%AC-%ED%93%A8%EB%A6%AC%ED%8C%8C%EC%9E%89-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%ED%86%A0%EB%84%88-200ml/45/category/24/display/1/",
    "brand": "엑시스와이",
    "brandAlias": "AXIS-Y",
    "volume": "200ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:33e969d0fda1443c63b911eb",
    "name": "엑시스와이 판테놀 10 스킨 스무딩 쉴드 크림",
    "category": "moisturizer",
    "sourceProductId": "73",
    "listingUrl": "https://www.axis-y.co.kr/product/%ED%8C%90%ED%85%8C%EB%86%80-10-%EC%8A%A4%ED%82%A8-%EC%8A%A4%EB%AC%B4%EB%94%A9-%EC%89%B4%EB%93%9C-%ED%81%AC%EB%A6%BC-50ml/73/category/24/display/1/",
    "brand": "엑시스와이",
    "brandAlias": "AXIS-Y",
    "volume": "50ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ebfc137f506e49e7e762b239",
    "name": "엑시스와이 트리플 PDRN 베리어 부스트 세럼",
    "category": "serum",
    "sourceProductId": "116",
    "listingUrl": "https://www.axis-y.co.kr/product/%ED%8A%B8%EB%A6%AC%ED%94%8C-pdrn-%EB%B2%A0%EB%A6%AC%EC%96%B4-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%84%B8%EB%9F%BC-30ml/116/category/24/display/1/",
    "brand": "엑시스와이",
    "brandAlias": "AXIS-Y",
    "volume": "30ml",
    "listingOnly": true,
    "formulaVerified": false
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
  const reviewedFormula = item.id === "listed:3ece0d2bd67c03c9c2e2818a";
  const actualFormula = reviewedFormula
    ? readOfficialFormula(null, item, Date.parse("2026-12-30T21:56:07Z"))
    : readOfficialFormula(null, item);
  expect(actualFormula?.ingredients?.length ?? null).toBe(reviewedFormula ? 38 : null);
  expect(actualFormula === null).toBe(!reviewedFormula);
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

test("preserves the existing AXIS-Y quinoa cleanser lookup", () => {
  expect(getRoutineLookupProduct("listed:77590c861390f3816b07dea4")).toMatchObject({ sourceProductId: "44", category: "cleanser" });
});
