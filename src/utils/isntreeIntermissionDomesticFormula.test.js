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
  ["listed:6a38d2c607b074020954afba", "이즈앤트리", "serum", "50ml", "357", 42, 3051920745],
  ["listed:ef9fde475e56b0d6bca0697d", "이즈앤트리", "moisturizer", "30ml", "165", 62, 3920229062],
  ["listed:f0d3413c481921eaa41c1460", "인터미션", "moisturizer", "70ml", "68", 37, 335319158],
  ["listed:ec8b7dcd48c6f522263a33f1", "인포디플러스", "serum", "30ml", "50", 29, 1914471519],
  ["listed:6c085552e831c174e28b5a10", "인포디플러스", "serum", "30ml", "51", 39, 347860568],
])("connects the exact current Korean formula for %s", (id, brand, category, volume, sourceProductId, count, hash) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  const listingUrl = new URL(product.listingUrl);\n  expect(listingUrl.searchParams.get("product_no") === sourceProductId || listingUrl.pathname.includes(`/${sourceProductId}/`)).toBe(true);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: product.name, category, volume, sourceUrl: product.listingUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(ingredientHash(formula.ingredients)).toBe(hash);
  expect(readOfficialFormula(null, { ...product, volume: "1ml" })).toBeNull();
});
