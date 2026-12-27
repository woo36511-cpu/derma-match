import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("registers the Korean VT Red Booster essence as a search-only listing", () => {
  const id = "listed:10d43e4fbfec38a2e0214462";
  const query = "브이티 레드 부스터 리들샷 300 50ml";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    sourceProductId: "1616",
    category: "serum",
    volume: "50ml",
    listingOnly: true,
    formulaVerified: false
  });
  expect(exactRoutineLookupProducts(query, "serum")).toContain(item);
  expect(searchRoutineProducts(query, 20, false, ["serum"]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, ["toner"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
  expect(getRankedProductCandidates("serum", 30).map(product => product.id)).not.toContain(id);
  expect(getRoutineLookupProduct("listed:e259180a9fd9d25fe3bffe27")).toMatchObject({ category: "serum" });
});
