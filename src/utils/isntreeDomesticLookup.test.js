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
});

test.each([
  "listed:1297f93d41367be6341b026c",
  "listed:4d22c5f6f6b8813f42067e2c",
])("keeps %s unverified when the current domestic full declaration is unavailable", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test.each([
  ["listed:6a38d2c607b074020954afba", "정제수", "아스코빅애씨드", 42],
  ["listed:ef9fde475e56b0d6bca0697d", "정제수", "에스에이치-올리고펩타이드-1", 62],
])("reads the verified current domestic formula for %s without granting recommendation eligibility", (id, firstIngredient, lastIngredient, ingredientCount) => {
  const formula = readOfficialFormula(null, getRoutineLookupProduct(id));

  expect(formula).toBeTruthy();
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(formula.ingredients[0]).toBe(firstIngredient);
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
});
