import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("keeps the domestic Charmzone 120ml toner searchable independently of recommendation", () => {
  const id = "listed:07d43bb00b625c341cea4dca";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id, brand: "참존", category: "toner", volume: "120ml",
    sourceProductId: "1103322083", listingOnly: true, formulaVerified: false
  });
  expect(exactRoutineLookupProducts(product.name, "toner")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["toner"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRoutineLookupProduct("listed:6c9f303f699f6567ff09f55e").id).toBe("listed:6c9f303f699f6567ff09f55e");
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("toner", 20).map(candidate => candidate.id)).not.toContain(id);
});
