import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:b9c66304daf49ad03777e7c5",
    "name": "AHC 콜라쥬비네이션 리프트4 트리트먼트 에멀젼",
    "brand": "AHC",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "4926",
    "listingUrl": "https://www.ahc.co.kr/shop/product/productView?prdIdx=4926&prdCategory=0039&skinCategory=0082",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:c5ace6f97e8dbebcc5eac3ba",
    "name": "AHC 프라임 엑스퍼트 EX 부스팅 토너",
    "brand": "AHC",
    "category": "toner",
    "volume": "130ml",
    "sourceProductId": "5923",
    "listingUrl": "https://www.ahc.co.kr/shop/product/productView?prdIdx=5923&prdCategory=0035&skinCategory=0081",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:dd6ac0c8c6862a0e8cefe979",
    "name": "보호 하이퍼 말차 올인원 로션",
    "brand": "BOHO",
    "brandAlias": "보호",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "A000000246717",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000246717",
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
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

test("retains the existing Only For Man cleanser and toner lookup IDs", () => {
  expect(getRoutineLookupProduct("listed:0af27a6275dc7e5bc6332c09")).toMatchObject({ brand: "AHC" });
});
