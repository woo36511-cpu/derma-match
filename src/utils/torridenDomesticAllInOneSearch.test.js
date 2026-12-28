import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listing = {
  "id": "listed:ac14ba56c773d9e6dabaf2cf",
  "name": "토리든 다이브인 포맨 저분자 히알루론산 올인원",
  "brand": "토리든",
  "brandAlias": "Torriden",
  "category": "moisturizer",
  "volume": "200g",
  "sourceProductId": "228",
  "listingUrl": "https://www.torriden.com/goods/goods_view.php?goodsNo=228",
  "listingOnly": true,
  "formulaVerified": false
};

test("the 200g Torriden all-in-one is a searchable facial moisturizer with a stable listed ID", () => {
  const product = getRoutineLookupProduct(listing.id);

  expect(product).toMatchObject({ ...listing, allInOne: true });
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, ["cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 50).map(candidate => candidate.id)).not.toContain(product.id);
});

test("the distinct Torriden 200ml gel lotion retains its official lookup ID", () => {
  expect(getRoutineLookupProduct("lookup:torriden:2272")).toMatchObject({
    category: "moisturizer",
    volume: "200ml",
  });
});
