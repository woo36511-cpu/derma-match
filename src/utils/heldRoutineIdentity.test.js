import { heldRoutineIds } from "./heldRoutineIdentity";
import approvals from "../data/catalogRecommendationApprovals.json";

const ids = [105, 106, 107, 108, 109, 110, 136, 137];
const cohort = approvals.filter(row => ids.includes(row.id));

test("a formula hold preserves numeric routine IDs and reactions without restoring eligibility", () => {
  expect(cohort).toHaveLength(ids.length);
  jest.isolateModules(() => {
    const stripped = { ...jest.requireActual("../data/verifiedRoutineFormulas.json") };
    for (const row of cohort) delete stripped[row.lookupId];
    jest.doMock("../data/verifiedRoutineFormulas.json", () => stripped);
    try {
      const { getRoutineLookupProduct, getCanonicalRoutineProductId } = require("./routineLookup");
      const { readCurrentRoutine, writeCurrentRoutine } = require("./currentRoutineReview");
      const { readOfficialFormula } = require("../services/officialCosmetics");
      const { getProductById } = require("./productCatalog");
      const { getProductEvidenceStatus } = require("./productEvidence");
      const { getRankedProductCandidates } = require("./routineRecommendation");
      for (const { id, lookupId, name, volume } of cohort) {
        const item = getRoutineLookupProduct(id);
        expect(item).toMatchObject({ id, name, volume, listingOnly: true, formulaVerified: false });
        expect(getRoutineLookupProduct(lookupId)).toBe(item);
        expect(getCanonicalRoutineProductId(lookupId)).toBe(id);
        expect(getProductById(id)).toBeUndefined();
        expect(getProductEvidenceStatus(item).eligible).toBe(false);
        expect(readOfficialFormula(null, item)).toBeNull();
        expect(item.fullIngredients).toBeUndefined();
      }
      const expected = ids.map(id => ({ id, reaction: id === 110 ? "wash_tight" : "irritation" }));
      let value = JSON.stringify([...expected, { id: cohort[0].lookupId, reaction: "comfortable" }]);
      const storage = { getItem: () => value, setItem: (_, next) => { value = next; } };
      expect(readCurrentRoutine(storage, "test")).toEqual(expected);
      writeCurrentRoutine(storage, "test", expected);
      expect(readCurrentRoutine(storage, "test")).toEqual(expected);
      for (const slot of ["cleanser", "serum", "cream"]) {
        const options = getRankedProductCandidates(slot, 5);
        expect(options.some(row => ids.includes(row.id))).toBe(false);
      }
    } finally {
      jest.dontMock("../data/verifiedRoutineFormulas.json");
    }
  });
});

test("saved identity never crosses conflicting, ambiguous, unavailable or active listings", () => {
  const a = cohort.find(row => row.id === 107);
  const p = { id: a.lookupId, name: a.name, category: "moisturizer", brand: a.brand,
    volume: a.volume, officialUrl: a.link, listingOnly: true, formulaVerified: false };
  const bind = (entries, records = [a], formulas = {}, blocked = false) =>
    heldRoutineIds(entries, records, formulas, () => blocked);
  expect([...bind([p])]).toEqual([[p.id, a.id]]);
  for (const changed of [{ name: "other" }, { brand: "other" }, { category: "toner" },
    { officialUrl: a.link + "?other=1" }, { volume: "1ml" }, { sourceMarket: "US" },
    { experienceLookupId: "other" }, { formulaLookupId: "other" }, { formulaVerified: true }]) {
    expect(bind([{ ...p, ...changed }]).size).toBe(0);
  }
  expect(bind([p, p]).size).toBe(0);
  expect(bind([p], [a, a]).size).toBe(0);
  expect(bind([p], [a, { ...a, id: 999 }]).size).toBe(0);
  expect(bind([p, { id: a.id }]).size).toBe(0);
  expect(bind([p], [a], { [p.id]: {} }).size).toBe(0);
  expect(bind([p], [a], {}, true).size).toBe(0);
});
