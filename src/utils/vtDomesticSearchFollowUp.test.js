import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:3484369c57b20608fe4138ce",
    "name": "브이티 시카 스킨 대용량",
    "category": "toner",
    "sourceProductId": "398",
    "listingUrl": "https://vt-cosmetics.com/product/detail.html?cate_no=510&display_group=1&product_no=398",
    "brand": "브이티",
    "brandAlias": "VT Cosmetics",
    "volume": "510ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0ad785c9f9b1050d07d6bc10",
    "name": "브이티 리들샷 포 맨 올인원 100M+",
    "category": "moisturizer",
    "sourceProductId": "2164",
    "listingUrl": "https://vt-cosmetics.com/product/detail.html?cate_no=510&display_group=1&product_no=2164",
    "brand": "브이티",
    "brandAlias": "VT Cosmetics",
    "volume": "150ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:06305b7644a505c8ebd4586c",
    "name": "브이티 비타민 C 아스타잔틴 세럼",
    "category": "serum",
    "sourceProductId": "2275",
    "listingUrl": "https://vt-cosmetics.com/product/detail.html?cate_no=510&display_group=1&product_no=2275",
    "brand": "브이티",
    "brandAlias": "VT Cosmetics",
    "volume": "30ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:a704c932584e923bbb406893",
    "name": "브이티 하이드롭 리들샷 100hL",
    "category": "serum",
    "sourceProductId": "1383",
    "listingUrl": "https://vt-cosmetics.com/product/detail.html?cate_no=510&display_group=1&product_no=1383",
    "brand": "브이티",
    "brandAlias": "VT Cosmetics",
    "volume": "50ml",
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

test("preserves the existing VT Hydrop cream identity", () => {
  expect(getRoutineLookupProduct("lookup:vt:2020")).toMatchObject({ category: "moisturizer" });
});
