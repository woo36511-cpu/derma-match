import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("keeps the domestic 30ml Juvelook Advanced cream searchable under its own ID", () => {
  const id = "listed:69452e0d1efa0e8c7ce62cb1";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    brand: "쥬베룩",
    category: "moisturizer",
    volume: "30ml",
    sourceProductId: "31",
    listingOnly: true,
    formulaVerified: false
  });
  expect(getRoutineLookupProduct("listed:5d11887371fba9d32201a179").id).not.toBe(id);
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 20).map(candidate => candidate.id)).not.toContain(id);
});
