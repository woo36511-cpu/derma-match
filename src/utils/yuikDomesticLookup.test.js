import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:d21eb8d8b6b46cc9deaffa0c", "834", "serum", "30ml"],
  ["listed:142c56d0d8bc0c4fda038230", "906", "moisturizer", "60ml"],
  ["listed:c802b99f8b7f78a965570249", "777", "serum", "30ml"],
  ["listed:ea5b72e20b2fa8c11f4057d2", "30", "cleanser", "120ml"],
])("keeps YUIK listing %s searchable and available to saved routines", (id, sourceProductId, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    brand: "유이크",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(product.listingUrl).hostname.replace(/^www\./, "")).toBe("theuiq.com");
  expect(new URL(product.image).hostname.replace(/^www\./, "")).toBe("theuiq.com");
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test.each([
  "listed:142c56d0d8bc0c4fda038230",
  "listed:c802b99f8b7f78a965570249",
  "listed:ea5b72e20b2fa8c11f4057d2",
])("keeps the unverified YUIK formula %s unavailable", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test("preserves existing YUIK cleanser, toner, serum, and moisturizer listings", () => {
  expect(getRoutineLookupProduct("listed:b79ace16692a2606bd5cab66")).toMatchObject({ category: "cleanser" });
  expect(getRoutineLookupProduct("listed:3f0f6f5f2087632832375482")).toMatchObject({ category: "toner" });
  expect(getRoutineLookupProduct("listed:1434e4795c07db478f239604")).toMatchObject({ category: "serum" });
  expect(getRoutineLookupProduct("listed:56ff738f344b4b8a8de28551")).toMatchObject({ category: "moisturizer" });
});
