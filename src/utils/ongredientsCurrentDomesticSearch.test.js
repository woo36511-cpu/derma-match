import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "온그리디언츠 바쿠글로우 캡슐 로션 150ml",
    "brand": "온그리디언츠",
    "brandAlias": "Ongredients",
    "category": "moisturizer",
    "volume": "150ml",
    "sourceProductId": "130",
    "listingUrl": "https://ongredients.com/product/detail.html?cate_no=24&display_group=1&product_no=130",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:6352fb12c976a05c014b01df"
  },
  {
    "name": "온그리디언츠 베리베리 핑크비타 캡슐 로션 150ml",
    "brand": "온그리디언츠",
    "brandAlias": "Ongredients",
    "category": "moisturizer",
    "volume": "150ml",
    "sourceProductId": "150",
    "listingUrl": "https://m.ongredients.com/product/%EB%B2%A0%EB%A6%AC%EB%B2%A0%EB%A6%AC-%ED%95%91%ED%81%AC%EB%B9%84%ED%83%80-%EC%BA%A1%EC%8A%90-%EB%A1%9C%EC%85%98-150ml/150/category/86/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:019fd7d8c9b5e81972f5f325"
  },
  {
    "name": "온그리디언츠 더마 세라딥 부스팅 세럼 50ml",
    "brand": "온그리디언츠",
    "brandAlias": "Ongredients",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "142",
    "listingUrl": "https://ongredients.com/product/detail.html?cate_no=90&display_group=1&product_no=142",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:5f0eb4705dfb07d61bd4679d"
  },
  {
    "name": "온그리디언츠 더마 세라딥 프레시 클렌징 밀크",
    "brand": "온그리디언츠",
    "brandAlias": "Ongredients",
    "category": "cleanser",
    "sourceProductId": "167",
    "listingUrl": "https://ongredients.com/product/detail.html?cate_no=88&display_group=1&product_no=167",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:9cac90c077f39920782e1388"
  },
  {
    "name": "온그리디언츠 더마 세라딥 리페어 캡슐 크림",
    "brand": "온그리디언츠",
    "brandAlias": "Ongredients",
    "category": "moisturizer",
    "sourceProductId": "151",
    "listingUrl": "https://m.ongredients.com/product/%EB%8D%94%EB%A7%88-%EC%84%B8%EB%9D%BC%EB%94%A5-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%BA%A1%EC%8A%90-%ED%81%AC%EB%A6%BC/151/category/90/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:4900b3006de68a7014f0c3f8"
  }
];

test.each(listings)("$name is searchable, correctly categorized and not recommendation-approved", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category === "cleanser" ? "toner" : "cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 50).map(candidate => candidate.id)).not.toContain(product.id);
});
test("existing Ongredients official and listed identities remain intact", () => {
  expect(getRoutineLookupProduct("lookup:ongredients:291")).toMatchObject({category:"moisturizer", volume:"220ml"});
  expect(getRoutineLookupProduct("lookup:ongredients:276")).toMatchObject({category:"cleanser", volume:"120ml"});
  expect(getRoutineLookupProduct("listed:e92f7395dddb4cb46319f124")).toMatchObject({category:"moisturizer", volume:"80ml"});
  expect(getRoutineLookupProduct("listed:30d3a0f6b102b42ed5fcf62e")).toMatchObject({category:"moisturizer", volume:"30ml"});
});
