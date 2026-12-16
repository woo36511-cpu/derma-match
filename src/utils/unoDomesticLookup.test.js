import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("preserves the domestic UNO scrub cleanser search identity", () => {
  const id = "listed:2bc1382c8baba5f629f72ca8";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand: "우노", category: "cleanser", volume: "130g", listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("goodsNo")).toBe("A000000238597");
  expect(exactRoutineLookupProducts(product.name, "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cleanser", 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toMatchObject({ sourceUrl: product.listingUrl, volume: "130g" });
});
