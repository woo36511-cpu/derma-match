import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:b3511eb38293f19b86407ee4", "cleanser", "75ml", "26"],
  ["listed:016a168022a2b69641b48541", "cleanser", "200ml", "15"],
  ["listed:96d257b51e096ea87840d904", "serum", "15ml", "40"],
])("preserves the domestic Yon-Ka search and routine identity for %s", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({ id, brand: "용카", category, volume, sourceProductId });
  expect(new URL(product.listingUrl).pathname).toContain(`/${sourceProductId}/category/`);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
