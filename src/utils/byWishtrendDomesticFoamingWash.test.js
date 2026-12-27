import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "바이위시트렌드 그린티 앤 엔자임 밀키 포밍 워시",
    "category": "cleanser",
    "sourceProductId": "8461305911",
    "listingUrl": "https://bywishtrend.com/ko/products/green-tea-enzyme-milky-foaming-wash",
    "brand": "바이위시트렌드",
    "brandAlias": "By Wishtrend",
    "volume": "140ml",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:f2ac6fbbe7c915262fe1ae5e"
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

test("preserves the existing Mandelic Acid toner identity", () => {
  expect(exactRoutineLookupProducts("바이위시트렌드 만델릭 애씨드 젠틀 엑스폴리에이팅 토너", "toner").map(item => item.id)).toContain(50);
});
