import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:77ea9bfb9f41f9efec8b17a0", "cleanser", "160ml", "67"],
  ["listed:e03084c1667ab31b2b32d5b6", "cleanser", "300ml", "85"],
  ["listed:6f51763e793703577259a336", "moisturizer", "210ml", "118"],
])("keeps Yuripibu listing %s searchable and available to saved routines", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("product_no")).toBe(sourceProductId);
  expect(product.image).toContain("www.yuripibu.com/web/product/big/");
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toMatchObject({ name: product.name, category, volume });
});

test("preserves the existing Grante cleansing oil search ID", () => {
  expect(getRoutineLookupProduct("listed:427673d07ed6b20266093753")).toMatchObject({ category: "cleanser" });
});
