import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("keeps domestic TIAM Vita C Source available for search and saved routines", () => {
  const id = "listed:492c8885daa4c9e26d883129";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name: "티암 비타 씨 소스",
    category: "serum",
    listingOnly: true,
  });
  expect(exactRoutineLookupProducts(product.name, "serum")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("serum", 30).map(candidate => candidate.id)).not.toContain(id);
});
