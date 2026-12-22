import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:ee0f90b71414f6e928062bb2",
    "name": "파이코어 디퍼런씨 클렌징폼",
    "category": "cleanser",
    "volume": "120ml",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?cate_no=125&display_group=1&product_no=24"
  },
  {
    "id": "listed:e53e38116c22cb9d9cc98e85",
    "name": "파이코어 디퍼런씨 토너패드",
    "category": "toner",
    "volume": "70매",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?cate_no=125&display_group=1&product_no=21"
  },
  {
    "id": "listed:a40f6c3e640455981d189d1a",
    "name": "파이코어 디퍼런씨 세럼",
    "category": "serum",
    "volume": "40ml",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?product_no=23"
  },
  {
    "id": "listed:237b1a710a7ede1589b4bd44",
    "name": "파이코어 디퍼런씨 1989 스피큐-샷",
    "category": "serum",
    "volume": "50ml",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?product_no=118"
  },
  {
    "id": "listed:6c0a574b9b7d315c316c07f4",
    "name": "파이코어 아카시카 토너 히알캡슐 100 솔루션",
    "category": "toner",
    "volume": "250ml",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?cate_no=168&display_group=1&product_no=316"
  },
  {
    "id": "listed:0c56120185a8f71759848b2b",
    "name": "파이코어 아카시카 세럼 히알캡슐 100 솔루션",
    "category": "serum",
    "volume": "50ml",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?cate_no=168&display_group=1&product_no=317"
  },
  {
    "id": "listed:029b3a2fb9e9f772b727968b",
    "name": "파이코어 아카시카 크림 히알캡슐 100 솔루션",
    "category": "moisturizer",
    "volume": "50ml",
    "listingUrl": "https://m.picore.co.kr/product/detail.html?cate_no=168&display_group=1&product_no=318"
  }
];

test.each(listings)("finds and restores the domestic search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
