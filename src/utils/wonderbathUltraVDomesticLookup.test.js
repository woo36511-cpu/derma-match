import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  [
    "listed:26bbc76190c4d1528ae121e2",
    "moisturizer",
    "513",
    "70ml",
    true
  ],
  [
    "listed:b97a2ec28e1a415d28584628",
    "toner",
    "492",
    "130ml",
    true
  ],
  [
    "listed:c3a2c4442d4e2e384a35f6ee",
    "cleanser",
    "396",
    "130ml",
    false
  ],
  [
    "listed:da64bc476a0ad07e82b59452",
    "serum",
    "1000000323",
    "8ml × 4개입",
    false
  ],
  [
    "listed:ad2c21b50aca72b095d2b402",
    "moisturizer",
    "1000000043",
    "50ml",
    true
  ],
  [
    "listed:b9f68f379d8550482981c4e9",
    "serum",
    "187",
    "50ml",
    true
  ],
  [
    "listed:a8e6c686d2dd89a3a7a5b633",
    "serum",
    "205",
    "50ml",
    true
  ],
  [
    "listed:778da384722af05546b631d1",
    "serum",
    "176",
    "30ml",
    true
  ],
  [
    "listed:c8976b34df71016afd926390",
    "serum",
    "262",
    "130ml",
    false
  ]
])("preserves search and routine identity for %s", (id, category, sourceProductId, volume, formulaAvailable) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, sourceProductId, volume, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const recommendationSlot = category === "moisturizer" ? "cream" : category;
  expect(getRankedProductCandidates(recommendationSlot, 10).map(candidate => candidate.id)).not.toContain(id);
  expect(Boolean(readOfficialFormula(null, product))).toBe(formulaAvailable);
});
