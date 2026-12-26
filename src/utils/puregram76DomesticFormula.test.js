import formulas from "../data/verifiedRoutineFormulas.json";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts } from "./routineLookup";

test("shows the reviewed Korean Puregram SKU 76 formula with the original search ID", () => {
  const id = "listed:9222de996d32911c03b0a111";
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  const now = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "cleanser", volume: "200ml", listingOnly: true });
  expect(exactRoutineLookupProducts(product.name + " 200ml", "cleanser")).toContain(product);
  expect(readOfficialFormula(null, product, now)).toBe(formula);
  expect(formula.ingredients).toHaveLength(60);
  expect(formula.ingredients).toContain("1,2-헥산다이올");
  expect(formula.ingredients.at(-1)).toBe("하이알루로닉애씨드");
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, now)).toBeNull();
  expect(products.some(row => row.id === id)).toBe(false);
});
