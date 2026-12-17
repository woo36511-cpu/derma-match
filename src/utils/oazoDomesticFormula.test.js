import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  const serialized = JSON.stringify(ingredients);
  let hash = 2166136261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test.each([
  ["listed:ea2c80513ba7be45f3316853","moisturizer","50ml","58",54,3606785133],
  ["listed:cd6016a0a638abe866a6ee83","serum","30ml","57",31,198373212],
])("connects the exact domestic OAZO formula for %s", (id, category, volume, sourceProductId, count, hash) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand: "오아조", category, volume, sourceProductId, listingOnly: true });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: product.name, category, volume, sourceUrl: product.listingUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(ingredientHash(formula.ingredients)).toBe(hash);
  expect(readOfficialFormula(null, { ...product, volume: "1ml" })).toBeNull();
});
