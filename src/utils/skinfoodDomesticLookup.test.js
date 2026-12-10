import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("registers the domestic SKINFOOD 150g scrub foam only as a searchable cleanser", () => {
  const id = "listed:9189b05727a022e0fef622b3";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "cleanser", volume: "150g", sourceProductId: "10323366", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, "cleanser")).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
