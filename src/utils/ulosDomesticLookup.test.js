import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("preserves the domestic ULOS skin lotion search identity", () => {
  const id = "listed:95aa1206c43797bfb25cdf77";
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({
    id,
    brand: "우르오스",
    category: "moisturizer",
    volume: "200ml",
    sourceProductId: "1000000034",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(product.listingUrl).searchParams.get("goodsNo")).toBe("1000000034");
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("moisturizer", 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toMatchObject({ sourceUrl: product.listingUrl, volume: "200ml" });
});
