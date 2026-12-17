import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:96a74609f927382bc12610fc","2558230","130ml"],
  ["listed:53ee1b28a1d0d8c0d9adc864","44","150g"],
])("keeps the official IASO listing %s searchable and available to saved routines", (id, sourceProductId, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, volume, category: "cleanser", listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("branduid")).toBe(sourceProductId);
  expect(new URL(product.image).hostname).toBe("www.iaso.co.kr");
  expect(exactRoutineLookupProducts(product.name, "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cleanser", 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toMatchObject({ name: product.name, category: "cleanser", volume, sourceUrl: product.listingUrl });
});
