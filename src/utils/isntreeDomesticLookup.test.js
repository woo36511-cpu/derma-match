import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:1297f93d41367be6341b026c", "322", "cleanser", "200ml"],
  ["listed:4d22c5f6f6b8813f42067e2c", "156", "cleanser", "1g x 25"],
  ["listed:6a38d2c607b074020954afba", "357", "serum", "50ml"],
  ["listed:ef9fde475e56b0d6bca0697d", "165", "moisturizer", "30ml"],
])("keeps the official ISNTREE listing %s searchable without recommendation eligibility", (id, sourceProductId, category, volume) => {
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({
    id,
    sourceProductId,
    category,
    volume,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(product.listingUrl).pathname).toContain(`/${sourceProductId}/category/`);
  expect(new URL(product.image).hostname).toBe("isntree.com");
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
