import { products } from "../data/products";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const productsById = [
  ["listed:9189b05727a022e0fef622b3", "cleanser", "150g", "10323366"],
  ["listed:56327f2799cd73e527367b1f", "serum", "30ml", "10323696"],
  ["listed:6c4537001c2e0ad2917bf8fb", "cleanser", "150ml", "1463"],
  ["listed:817cc9c751cdc8ead650f96b", "toner", "180ml", "1532"],
  ["listed:3821c95b9194e1cd4e8642bc", "moisturizer", "70ml", "10321856"],
  ["listed:9f1c45cbbe49ffcb62284284", "moisturizer", "180ml", "1531"],
];

test.each(productsById)("keeps SKINFOOD product %s in the confirmed search category", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true });
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:9189b05727a022e0fef622b3", 34, "정제수", "향료"],
  ["listed:6c4537001c2e0ad2917bf8fb", 32, "정제수", "리날룰"],
  ["listed:9f1c45cbbe49ffcb62284284", 35, "정제수", "헥실신남알"],
])("publishes only the exact reviewed SKINFOOD formula %s", (id, ingredientCount, firstIngredient, lastIngredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(publishedFormulas[id]);
  expect(formula).toMatchObject({
    name: product.name,
    category: product.category,
    volume: product.volume,
    sourceUrl: product.listingUrl,
  });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(formula.ingredients[0]).toBe(firstIngredient);
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
});

test.each([
  "listed:56327f2799cd73e527367b1f",
  "listed:817cc9c751cdc8ead650f96b",
  "listed:3821c95b9194e1cd4e8642bc",
])("keeps unreviewed SKINFOOD formula %s unpublished", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});
