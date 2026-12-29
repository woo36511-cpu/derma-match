import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("the domestic FULLY 90ml cream has a stable search and routine identity", () => {
  const product = getRoutineLookupProduct("listed:b3361f590a4a3facf0caa3c7");
  expect(product).toMatchObject({
    "id": "listed:b3361f590a4a3facf0caa3c7",
    "name": "풀리 율무 나이아신 푸딩 크림",
    "brand": "풀리",
    "brandAlias": "FULLY",
    "category": "moisturizer",
    "volume": "90ml",
    "sourceProductId": "1002098582",
    "listingUrl": "https://www.kurly.com/goods/1002098582",
    "listingOnly": true,
    "formulaVerified": false
  });
  expect(searchRoutineProducts(product.name, 30, false, ["moisturizer"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 30).map(candidate => candidate.id))
    .not.toContain(product.id);
});
