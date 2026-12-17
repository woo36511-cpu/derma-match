import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:f70e1e15d20ef1f46ee85d13", "ACM60873", "cleanser", "130ml"],
  ["listed:7bb14bfac503628db11b6433", "ACM60877", "serum", "50ml"],
  ["listed:9c3f7ab3818bb0f10c0969ea", "ACM60876", "toner", undefined],
  ["listed:4c35062be8a77d5f1fa3c0c6", "ACM60881", "moisturizer", "50ml"],
  ["listed:75c8cd0ba596ef6af72ed554", "ACMABVV1", "moisturizer", "50ml"],
])("keeps the official ISAKNOX listing %s searchable without recommendation eligibility", (id, sourceProductId, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, category, listingOnly: true, formulaVerified: false, ...(volume ? { volume } : {}) });
  expect(new URL(product.listingUrl).searchParams.get("pid")).toBe(sourceProductId);
  expect(new URL(product.image).hostname).toBe("www.careshop.co.kr");
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test.each([
  "listed:7bb14bfac503628db11b6433",
  "listed:9c3f7ab3818bb0f10c0969ea",
  "listed:4c35062be8a77d5f1fa3c0c6",
  "listed:75c8cd0ba596ef6af72ed554",
])("keeps the unverified ISAKNOX formula %s unavailable", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});
