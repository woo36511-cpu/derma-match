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
  ["listed:3e939419099ca5435bc38420", "moisturizer", "cream", "80ml", "1785", 49, 2353618889],
  ["listed:ca5b02576eb692158cf96d56", "toner", "toner", "300ml", "1789", 34, 2624404181],
])("connects the exact Wellage domestic formula to %s", (id, category, slot, volume, sourceProductId, count, hash) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(slot, 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: item.name, category, volume, sourceUrl: item.listingUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain("1,2-헥산다이올");
  expect(ingredientHash(formula.ingredients)).toBe(hash);
});

test("leaves the wash-off peeling solution outside this toner formula batch", () => {
  const item = getRoutineLookupProduct("listed:ab4bc0f91242bec46f70e630");
  expect(readOfficialFormula(null, item)).toBeNull();
});

test.each(["lookup:wellage:1136", "lookup:wellage:1468", "lookup:wellage:1768"])(
  "preserves the separately listed Wellage size %s",
  id => {
    const item = getRoutineLookupProduct(id);
    expect(item.id).toBe(id);
    expect(readOfficialFormula(null, item)).toBeNull();
  }
);
