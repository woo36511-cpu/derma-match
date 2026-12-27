import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "SVR 토피알리즈 크림",
    "category": "moisturizer",
    "sourceProductId": "1000769061598",
    "listingUrl": "https://www.ssg.com/item/itemView.ssg?itemId=1000769061598&itemSsgCollectYn=N&salestrNo=6005&siteNo=6004",
    "brand": "SVR",
    "brandAlias": "에스브이알",
    "volume": "400ml",
    "usageArea": "face_and_body",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:8bd9c3d52622346dfcb5fd8e"
  },
  {
    "name": "SVR 토피알리즈 젤라방",
    "category": "cleanser",
    "sourceProductId": "1000869815532",
    "listingUrl": "https://shinsegaemall.ssg.com/item/itemView.ssg?itemId=1000869815532&salestrNo=6005&siteNo=6004",
    "brand": "SVR",
    "brandAlias": "에스브이알",
    "volume": "400ml",
    "usageArea": "face_and_body",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:976992459a7b0f309401bd09"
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

test("preserves the existing SVR face cleanser and VDL cleansing oil IDs", () => {
  expect(getRoutineLookupProduct("listed:035f91ecb1f03b6ff09243b4")).toMatchObject({ brand: "SVR", category: "cleanser" });
  expect(getRoutineLookupProduct("listed:cc745f54161376ec7e4d8b8a")).toMatchObject({ category: "cleanser" });
});
