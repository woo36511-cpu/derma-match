import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:4786623f0968a0d995df7522","cleanser","200ml","A000000002323"],
  ["listed:ba01cc6ad777c01d6348e4fd","cleanser","500ml","A000000218399"],
  ["listed:08c28606d24e7eff12c4becc","moisturizer","40ml","A000000152580"],
])("keeps Uriage listing %s searchable and available to saved routines", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("goodsNo")).toBe(sourceProductId);
  expect(product.image).toContain(sourceProductId);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});

test("preserves the existing 150 ml Uriage cleansing gel listing", () => {
  expect(getRoutineLookupProduct("listed:57898d1cf1f928699c20cf6d")).toMatchObject({ category: "cleanser" });
});
