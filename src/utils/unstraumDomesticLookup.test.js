import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:a4dc6edc950f1ff08aa703d4", "150ml", "18"],
  ["listed:06549da2e95b5a853d9267be", "150ml", "11"],
])("preserves the domestic Unstraum search and routine identity for %s", (id, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({
    id,
    brand: "운스트라움",
    category: "moisturizer",
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(product.listingUrl).pathname).toContain(`/${sourceProductId}/category/`);
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("moisturizer", 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
