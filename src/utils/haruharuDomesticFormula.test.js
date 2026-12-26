import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("links only the reviewed domestic unscented Haruharu 100ml cleanser", () => {
  const id = "listed:834df212a67bd1e0a4ffd158";
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({ id, volume: "100ml", sourceProductId: "409", category: "cleanser", listingOnly: true });
  expect(formula.ingredients).toHaveLength(24);
  expect(formula.ingredients[11]).toBe("흑미추출물(100ppm)");
  expect(formula.ingredients.at(-1)).toBe("에틸헥실글리세린");
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, { ...product, volume: "150ml" })).toBeNull();
  const query = product.name + " 100ml";
  expect(exactRoutineLookupProducts(query, "cleanser")).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cleanser", 50).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:4b36b2ea3d25d6dba6970b8e"))).toBeNull();
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:5dae4788b9c9a52c3785fe2e"))).toBeNull();
});

test("links domestic Haruharu unscented toner without conflating scented or 300ml listings", () => {
  const id = "listed:ef33987064bfd47b842818c6";
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({ id, volume: "150ml", sourceProductId: "517", category: "toner", listingOnly: true });
  expect(formula.ingredients).toHaveLength(22);
  expect(formula.ingredients[5]).toBe("흑미추출물(2,000ppm)");
  expect(formula.ingredients[16]).toBe("하이알루로닉애씨드(600ppm)");
  expect(formula.ingredients.at(-1)).toBe("사이클로덱스트린");
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, { ...product, volume: "300ml" })).toBeNull();
  const query = product.name + " 150ml";
  expect(exactRoutineLookupProducts(query, "toner")).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["toner"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("toner", 50).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:f231bf4f255b915ae5a7c480"))).toBeNull();
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:96c625bf7838fd859d909d5a"))).toBeNull();
});
