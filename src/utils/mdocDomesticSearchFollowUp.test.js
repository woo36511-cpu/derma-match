import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:b74ebd64ccefbe0e6c2cc286",
    "name": "엠도씨 릴리프 에센스 에멀젼",
    "brand": "엠도씨",
    "brandAlias": "MdoC",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "3",
    "listingUrl": "https://www.mdockorea.com/shop/shopdetail.html?GfDT=bmp7W1pF&branduid=3&current_category=008&mcode=004&scode=&search=&sort=manual&type=X&xcode=008",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:473750e9a8825975f5dd624f",
    "name": "엠도씨 릴리프 수딩 겔",
    "brand": "엠도씨",
    "brandAlias": "MdoC",
    "category": "moisturizer",
    "volume": "100g",
    "sourceProductId": "64",
    "listingUrl": "https://www.mdockorea.com/shop/shopdetail.html?GfDT=Zmx3UlQ%3D&branduid=64&current_category=008&mcode=005&scode=&search=&sort=manual&type=X&xcode=008",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:04b76b8d84866a7008da526e",
    "name": "엠도씨 나이트 이펙트 화이트닝 겔",
    "brand": "엠도씨",
    "brandAlias": "MdoC",
    "category": "moisturizer",
    "volume": "100g",
    "sourceProductId": "65",
    "listingUrl": "https://www.mdockorea.com/shop/shopdetail.html?branduid=65",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7f423aed21617946df4d6aee",
    "name": "엠도씨 수딩 샤벳 크림",
    "brand": "엠도씨",
    "brandAlias": "MdoC",
    "category": "moisturizer",
    "sourceProductId": "2553277",
    "listingUrl": "https://www.mdockorea.com/shop/shopdetail.html?branduid=2553277",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(rows)("looks up the exact Korean MdoC listing $sourceProductId", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 50).map(candidate => candidate.id)).not.toContain(product.id);
});
