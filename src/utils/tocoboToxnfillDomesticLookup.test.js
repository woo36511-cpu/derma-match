import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:98d83bcf0b767ec7de39a2ab",
    "name": "토코보 시카 카밍 파우더 워시",
    "brand": "토코보",
    "category": "cleanser",
    "sourceProductId": "85",
    "listingUrl": "https://tocobo.co.kr/product/detail.html?cate_no=47&display_group=1&product_no=85",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3d450f10c0addd8c99705a4b",
    "name": "톡스앤필 더마 프레쉬 캐모마일 젤 클렌저",
    "brand": "톡스앤필",
    "category": "cleanser",
    "sourceProductId": "106",
    "listingUrl": "https://www.toxnfillcosmetic.com/product/%ED%86%A1%EC%8A%A4%EC%95%A4%ED%95%84-%EB%8D%94%EB%A7%88-%ED%94%84%EB%A0%88%EC%89%AC-%EC%BA%90%EB%AA%A8%EB%A7%88%EC%9D%BC-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80/106/category/66/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:06495d5f94a19c881a1d9698",
    "name": "톡스앤필 더마모이스춰 토닝 밀크 클렌저",
    "brand": "톡스앤필",
    "category": "cleanser",
    "sourceProductId": "105",
    "listingUrl": "https://www.toxnfillcosmetic.com/product/%ED%86%A1%EC%8A%A4%EC%95%A4%ED%95%84-%EB%8D%94%EB%A7%88%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B6%B0-%ED%86%A0%EB%8B%9D-%EB%B0%80%ED%81%AC-%ED%81%B4%EB%A0%8C%EC%A0%80/105/category/66/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b1cbe5ce192806111a02bd23",
    "name": "톡스앤필 아쿠아 세라마이드 토너패드",
    "brand": "톡스앤필",
    "category": "toner",
    "sourceProductId": "33",
    "listingUrl": "https://www.toxnfillcosmetic.com/product/%ED%86%A1%EC%8A%A4%EC%95%A4%ED%95%84-%EC%95%84%EC%BF%A0%EC%95%84-%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%ED%86%A0%EB%84%88%ED%8C%A8%EB%93%9C-130g/33/category/63/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3ffbce0abd83aeb49e1d24e2",
    "name": "톡스앤필 히알루론 부스팅 앰플",
    "brand": "톡스앤필",
    "category": "serum",
    "sourceProductId": "30",
    "listingUrl": "https://www.toxnfillcosmetic.com/product/%ED%86%A1%EC%8A%A4%EC%95%A4%ED%95%84-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0-%EB%B6%80%EC%8A%A4%ED%8C%85-%EC%95%B0%ED%94%8C-30ml/30/category/63/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:adc07a69add260520747bb84",
    "name": "톡스앤필 세라마이드 코어크림",
    "brand": "톡스앤필",
    "category": "moisturizer",
    "sourceProductId": "32",
    "listingUrl": "https://www.toxnfillcosmetic.com/product/%ED%86%A1%EC%8A%A4%EC%95%A4%ED%95%84-%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%EC%BD%94%EC%96%B4%ED%81%AC%EB%A6%BC-50ml/32/category/63/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1488ae086a8217d431e5522c",
    "name": "톡스앤필 판테놀 밤",
    "brand": "톡스앤필",
    "category": "moisturizer",
    "sourceProductId": "35",
    "listingUrl": "https://www.toxnfillcosmetic.com/product/%ED%86%A1%EC%8A%A4%EC%95%A4%ED%95%84-%ED%8C%90%ED%85%8C%EB%86%80-%EB%B0%A4-30ml/35/category/63/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("$name is searchable and can be restored in a saved routine", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(listing.id);
});

test("keeps the existing TOXNFILL Panthenol Serum search ID and saved routine", () => {
  const product = getRoutineLookupProduct("listed:ca896b6c522d36f65e00d8da");
  expect(product).toMatchObject({ brand: "톡스앤필", category: "serum" });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
