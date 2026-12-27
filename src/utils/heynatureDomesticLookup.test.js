import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:3f7a25dee6cc78f81237d85c",
    "name": "헤이네이처 어성초 약산성 클렌징폼",
    "brand": "헤이네이처",
    "brandAlias": "Heynature",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "3519528",
    "listingUrl": "https://www.heynature.co.kr/shop/shopdetail.html?GfDT=bm19W1w%3D&branduid=3519528&current_category=009004&mcode=004&scode=&search=&sort=manual&type=Y&xcode=009",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3edc090914403994b49643bd",
    "name": "헤이네이처 어성초 카밍 토너",
    "brand": "헤이네이처",
    "brandAlias": "Heynature",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "3566321",
    "listingUrl": "https://www.heynature.co.kr/shop/shopdetail.html?GfDT=bWl3VA%3D%3D&branduid=3566321&current_category=014&mcode=001&scode=&search=&sort=manual&type=X&xcode=014",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:76de0d21be9dd182ba34ac3c",
    "name": "헤이네이처 어성초 로션",
    "brand": "헤이네이처",
    "brandAlias": "Heynature",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "29",
    "listingUrl": "https://www.heynature.co.kr/shop/shopdetail.html?GfDT=aml3Vw%3D%3D&branduid=29&current_category=009001&mcode=001&scode=&search=&sort=manual&type=Y&xcode=009",
    "listingOnly": true,
    "formulaVerified": false
  }
];

const verifiedCleanserId = "listed:3f7a25dee6cc78f81237d85c";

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

test("exposes only the reviewed Heynature cleanser formula for these listings", () => {
  const [cleanser, toner, lotion] = listings.map(listing => getRoutineLookupProduct(listing.id));
  expect(cleanser.id).toBe(verifiedCleanserId);
  expect(readOfficialFormula(null, cleanser)).toMatchObject({
    name: cleanser.name,
    category: "cleanser",
    volume: "120ml",
    sourceUrl: cleanser.listingUrl,
    evidenceUrl: "https://gi.esmplus.com/wokaixin/usungcho/cleansingfoam2.jpg",
  });
  expect(readOfficialFormula(null, cleanser).ingredients).toHaveLength(35);
  expect(readOfficialFormula(null, toner)).toBeNull();
  expect(readOfficialFormula(null, lotion)).toBeNull();
});

test("keeps the existing Heynature toner, cream and ampoule identifiers resolvable", () => {
  expect(getRoutineLookupProduct("listed:44800c5e183808cbdd4d95fb").category).toBe("toner");
  expect(getRoutineLookupProduct("listed:cf4639fc00664a381653e3c5").category).toBe("moisturizer");
  expect(getRoutineLookupProduct("listed:47035668bca3274b1ac71ab4").category).toBe("serum");
});
