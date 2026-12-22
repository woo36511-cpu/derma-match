import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:4244de0094b20c869688d79d",
    "name": "퐁당 리얼 이펙트 포어 클리어링 토너",
    "brand": "퐁당",
    "brandAlias": "Pong Dang",
    "category": "toner",
    "sourceProductId": "190",
    "listingUrl": "https://pongdangshop.com/product/detail.html?cate_no=128&display_group=1&product_no=190",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3167458af190e7ba231b9fe3",
    "name": "퐁당 리얼 이펙트 포어 타이트닝 세럼",
    "brand": "퐁당",
    "brandAlias": "Pong Dang",
    "category": "serum",
    "sourceProductId": "197",
    "listingUrl": "https://pongdangshop.com/product/detail.html?cate_no=128&display_group=1&product_no=197",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:99b6110c99227ab6a69bb3e0",
    "name": "퐁당 리얼 이펙트 포어 타이트닝 크림",
    "brand": "퐁당",
    "brandAlias": "Pong Dang",
    "category": "moisturizer",
    "sourceProductId": "198",
    "listingUrl": "https://pongdangshop.com/product/detail.html?cate_no=128&display_group=1&product_no=198",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2cde3249c472628ad2756b8b",
    "name": "퐁당 듀이 글로우 아줄렌 겔 토너 패드",
    "brand": "퐁당",
    "brandAlias": "Pong Dang",
    "category": "toner",
    "sourceProductId": "165",
    "listingUrl": "https://pongdangshop.com/product/detail.html?cate_no=128&display_group=1&product_no=165",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:22a72d90fbf174e292a6d40f",
    "name": "퐁당 래디언스 부스트 트루 비타민 C 23 세럼",
    "brand": "퐁당",
    "brandAlias": "Pong Dang",
    "category": "serum",
    "volume": "12ml",
    "sourceProductId": "189",
    "listingUrl": "https://pongdangshop.com/product/detail.html?cate_no=126&display_group=1&product_no=189",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:54fb52845014e09425dc08e4",
    "name": "퐁당 포어 클리어 비타-콜라 클렌징 폼",
    "brand": "퐁당",
    "brandAlias": "Pong Dang",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "147",
    "listingUrl": "https://pongdangshop.com/product/detail.html?cate_no=126&display_group=1&product_no=147",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
