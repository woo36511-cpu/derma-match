import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { readOfficialFormula } from "../services/officialCosmetics";

test("the verified Korean IOPE 150ml disclosure remains under the existing search ID", () => {
  const id = "listed:9cb2446bfe2bd8c746918b6e";
  const product = getRoutineLookupProduct(id);
  const checkedAt = Date.parse("2026-12-13T06:00:00Z");
  expect(product).toMatchObject({ id, volume: "150ml", category: "cleanser", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, "cleanser").map(row => row.id)).toContain(id);
  expect(readOfficialFormula(null, product, checkedAt)).toMatchObject({
    sourceUrl: product.listingUrl, volume: "150ml", hydrationSignal: false,
  });
  const formula = readOfficialFormula(null, product, checkedAt);
  expect(formula.ingredients).toHaveLength(23);
  expect(formula.ingredients[19]).toBe("1,2-헥산다이올");
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, checkedAt)).toBeNull();
});
