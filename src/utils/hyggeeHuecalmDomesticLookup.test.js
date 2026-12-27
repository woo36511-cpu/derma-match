import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:6ee269b5f39b7ab4ec90c43c",
    "name": "휘게 올인원 크림",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "moisturizer",
    "volume": "80ml",
    "sourceProductId": "44",
    "listingUrl": "https://hyggee.com/product/%EC%98%AC%EC%9D%B8%EC%9B%90-%ED%81%AC%EB%A6%BC-80ml/44/category/112/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:cd5988c46d166a289c0c06da",
    "name": "휘게 올인원 에센스",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "serum",
    "volume": "110ml",
    "sourceProductId": "45",
    "listingUrl": "https://hyggee.com/product/%EC%98%AC%EC%9D%B8%EC%9B%90-%EC%97%90%EC%84%BC%EC%8A%A4-110ml/45/category/112/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:cdb1962e906fbdd90d8a6149",
    "name": "휘게 내추럴 리페어 세럼",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "110",
    "listingUrl": "https://hyggee.com/product/%EB%82%B4%EC%B6%94%EB%9F%B4-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%84%B8%EB%9F%BC-120ml/110/category/117/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2b8ef98356c466e6ceb17f70",
    "name": "휘게 약산성 히알루론 젤 클렌저",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "116",
    "listingUrl": "https://hyggee.com/product/%EC%95%BD%EC%82%B0%EC%84%B1-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80-200ml/116/category/115/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b1ed8b894602d6dee328ad1e",
    "name": "휘게 릴리프 캐모마일 젤 토너",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "175",
    "listingUrl": "https://hyggee.com/product/%EB%A6%B4%EB%A6%AC%ED%94%84-%EC%BA%90%EB%AA%A8%EB%A7%88%EC%9D%BC-%EC%A0%A4-%ED%86%A0%EB%84%88-200ml/175/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:fc97f82f7e0b1b7d737338d6",
    "name": "휘게 소프트리셋 그린 클렌징 폼",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "184",
    "listingUrl": "https://hyggee.com/product/%EC%86%8C%ED%94%84%ED%8A%B8%EB%A6%AC%EC%85%8B-%EA%B7%B8%EB%A6%B0-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8F%BC-150ml/184/category/115/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:9257781109ded7f7ddde622f",
    "name": "휘게 오운 비건 카밍 토너",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "toner",
    "volume": "250ml",
    "sourceProductId": "196",
    "listingUrl": "https://hyggee.com/product/%EC%98%A4%EC%9A%B4-%EB%B9%84%EA%B1%B4-%EC%B9%B4%EB%B0%8D-%ED%86%A0%EB%84%88-250ml/196/category/120/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7d90c0d050d4f0189f483334",
    "name": "휘게 오운 비건 카밍 세럼",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "197",
    "listingUrl": "https://hyggee.com/product/%EC%98%A4%EC%9A%B4-%EB%B9%84%EA%B1%B4-%EC%B9%B4%EB%B0%8D-%EC%84%B8%EB%9F%BC-50ml/197/category/117/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:4f95c1f1fafd25bb10ea3caa",
    "name": "휘게 내추럴 리페어 크림",
    "brand": "휘게",
    "brandAlias": "HYGGEE",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "271",
    "listingUrl": "https://hyggee.com/product/%EB%82%B4%EC%B6%94%EB%9F%B4-%EB%A6%AC%ED%8E%98%EC%96%B4-%ED%81%AC%EB%A6%BC-50ml/271/category/112/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b8d83fff6bd56f3d28d6d603",
    "name": "휴캄 카밍 시카 히알 토너",
    "brand": "휴캄",
    "brandAlias": "HUECALM",
    "category": "toner",
    "volume": "250ml",
    "sourceProductId": "403",
    "listingUrl": "https://huecalm.com/product/%ED%9C%B4%EC%BA%84-%EC%B9%B4%EB%B0%8D-%EC%8B%9C%EC%B9%B4-%ED%9E%88%EC%95%8C-%ED%86%A0%EB%84%88-250ml/403/category/1/display/29/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3701bf3fc4043a7c059807a7",
    "name": "휴캄 밸런스 토너",
    "brand": "휴캄",
    "brandAlias": "HUECALM",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "409",
    "listingUrl": "https://huecalm.com/product/%ED%9C%B4%EC%BA%84-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%ED%86%A0%EB%84%88-150ml/409/category/234/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:842ec26aec51af60fe41d975",
    "name": "휴캄 탄력 세럼",
    "brand": "휴캄",
    "brandAlias": "HUECALM",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "410",
    "listingUrl": "https://huecalm.com/product/%ED%9C%B4%EC%BA%84-%ED%83%84%EB%A0%A5-%EC%84%B8%EB%9F%BC-50ml/410/category/234/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1cd035c63ac5e1e559d47c8e",
    "name": "휴캄 자작나무 딥 모이스처 크림",
    "brand": "휴캄",
    "brandAlias": "HUECALM",
    "category": "moisturizer",
    "volume": "70g",
    "sourceProductId": "411",
    "listingUrl": "https://huecalm.com/product/%ED%9C%B4%EC%BA%84-%EC%9E%90%EC%9E%91%EB%82%98%EB%AC%B4-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%81%AC%EB%A6%BC-70g/411/category/234/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7b213e1f813ef63f2e874c14",
    "name": "휴캄 결광 부스팅 클렌징 폼",
    "brand": "휴캄",
    "brandAlias": "HUECALM",
    "category": "cleanser",
    "volume": "160ml",
    "sourceProductId": "414",
    "listingUrl": "https://huecalm.com/product/%ED%9C%B4%EC%BA%84-%EA%B2%B0%EA%B4%91-%EB%B6%80%EC%8A%A4%ED%8C%85-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8F%BC-160ml/414/category/234/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:028364237912dbce8b8ee405",
    "name": "휴캄 히알 PDRN 수분 플럼핑 세럼",
    "brand": "휴캄",
    "brandAlias": "HUECALM",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "447",
    "listingUrl": "https://huecalm.com/product/%ED%9C%B4%EC%BA%84-%ED%9E%88%EC%95%8C-pdrn-%EC%88%98%EB%B6%84-%ED%94%8C%EB%9F%BC%ED%95%91-%EC%84%B8%EB%9F%BC-50ml/447/category/234/display/1/",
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
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

const reviewedFormulaIds = new Set([
  "listed:2b8ef98356c466e6ceb17f70",
  "listed:b1ed8b894602d6dee328ad1e",
]);

test.each(listings.filter(({ id }) => !reviewedFormulaIds.has(id)))(
  "keeps $name searchable while its formula awaits verification",
  ({ id }) => {
    expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
  },
);

test("keeps the existing Hyggee cleanser and cream and Huecalm cream IDs resolvable", () => {
  expect(getRoutineLookupProduct("listed:4a3927276d42f2b42c43d32c").category).toBe("cleanser");
  expect(getRoutineLookupProduct("listed:882640da0bcb114197a3d46a").category).toBe("moisturizer");
  expect(getRoutineLookupProduct("listed:a9521ff7fa35a030281e4d18").category).toBe("moisturizer");
});
