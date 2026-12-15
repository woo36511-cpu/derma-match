import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:4c1cc2f82322d29d9699f176", "toner", "200ml", "1000000083", "오우즈너리"],
  ["listed:830d28a0a52110087a4ea0af", "serum", "30ml", "1000000159", "오우즈너리"],
  ["listed:1ba29f0389978fcd82854ef9", "serum", "30ml", "1000000097", "오우즈너리"],
  ["listed:516df8cceaaebd361fa0289f", "moisturizer", "80ml", "1000000143", "오우즈너리"],
  ["listed:8e3630bc0728900abadffe6c", "toner", "90매", "A000000208089", "오어스"],
])("preserves domestic search and routine identity for %s", (id, category, volume, sourceProductId, brand) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  const source = new URL(item.listingUrl);
  expect(source.searchParams.get("goodsNo")).toBe(sourceProductId);
  expect(["www.ooznary.com", "www.oliveyoung.co.kr"]).toContain(source.hostname);
  expect(new URL(item.image).protocol).toBe("https:");
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const recommendationSlot = category === "moisturizer" ? "cream" : category;
  expect(getRankedProductCandidates(recommendationSlot, 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
