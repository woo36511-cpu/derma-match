import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const heldProducts = [
  ["listed:8ce896215126c9495f2751ee", "cleanser", "200ml", "46"],
  ["listed:9de348ba55c90ee466d93f41", "serum", "30ml", "44"]
];

test.each(heldProducts)("holds %s when the official domestic page omits a readable full ingredient declaration", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오늘31", category, volume, sourceProductId, listingOnly: true });
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category, 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
