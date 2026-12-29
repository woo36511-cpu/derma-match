import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("keeps the domestic Paula's Choice cleanser sizes as distinct search and saved identities", () => {
  const large = getRoutineLookupProduct("listed:a6866237982765e0be93fbe6");
  const regular = getRoutineLookupProduct("listed:ac29555bda38b9da060fb69a");
  expect(large).toMatchObject({
    volume: "473ml",
    sourceProductId: "A000000144053",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(regular.name).toContain("237ml");
  expect(searchRoutineProducts(large.name, 30, false, ["cleanser"]).matches).toContain(large);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(large))).toBe(large);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(regular))).toBe(regular);
  expect(readOfficialFormula(null, large)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 3).some(row => row.id === large.id)).toBe(false);
});
