import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  [
    "listed:b9f68f379d8550482981c4e9",
    "serum",
    "187",
    "50ml"
  ],
  [
    "listed:a8e6c686d2dd89a3a7a5b633",
    "serum",
    "205",
    "50ml"
  ],
  [
    "listed:778da384722af05546b631d1",
    "serum",
    "176",
    "30ml"
  ],
  [
    "listed:bef1898647708e41b510ec27",
    "serum",
    "139",
    "30ml"
  ],
  [
    "listed:7c5afe09a99282a8803449d7",
    "moisturizer",
    "210",
    "50ml"
  ],
  [
    "listed:5869666cf5b531cb86d2a0ed",
    "moisturizer",
    "101",
    "50ml"
  ]
])("preserves search and routine identity for %s", (id, category, sourceProductId, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, sourceProductId, volume, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const recommendationSlot = category === "moisturizer" ? "cream" : category;
  expect(getRankedProductCandidates(recommendationSlot, 10).map(candidate => candidate.id)).not.toContain(id);
});

test.each([
  "listed:b9f68f379d8550482981c4e9",
  "listed:a8e6c686d2dd89a3a7a5b633",
  "listed:778da384722af05546b631d1"
])("returns the verified domestic formula for %s without changing recommendation eligibility", id => {
  const product = getRoutineLookupProduct(id);
  expect(readOfficialFormula(null, product)).not.toBeNull();
});

test.each([
  "listed:bef1898647708e41b510ec27",
  "listed:7c5afe09a99282a8803449d7",
  "listed:5869666cf5b531cb86d2a0ed"
])("keeps unverified domestic formula null for %s", id => {
  const product = getRoutineLookupProduct(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
