import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listing = {
  "id": "listed:3fd81a1b00153c952c2cbcdc",
  "name": "오우즈너리 젯 블루 토너 300ml",
  "brand": "오우즈너리",
  "brandAlias": "Ooznary",
  "category": "toner",
  "volume": "300ml",
  "sourceProductId": "1000000000",
  "listingUrl": "https://m.ooznary.com/goods/goods_view.php?goodsNo=1000000000",
  "listingOnly": true,
  "formulaVerified": false
};

test("official Ooznary Jet Blue 300ml toner is searchable without formula or recommendation approval", () => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("toner", 50).map(candidate => candidate.id)).not.toContain(product.id);
  expect(getRoutineLookupProduct("listed:4c1cc2f82322d29d9699f176")).toMatchObject({ category: "toner", volume: "200ml" });
  expect(getRoutineLookupProduct("listed:277055770f4ebd2905f88e53")).toMatchObject({ category: "serum" });
});
