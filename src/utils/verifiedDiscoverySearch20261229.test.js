import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["lookup:haedals:65", "해달씨 아쿠아 시카 카밍 미스트", "toner", "100ml"],
  ["lookup:wellage:1942", "웰라쥬 리얼 히알루로닉 크림 클렌징 폼", "cleanser", "150ml"],
])("keeps verified domestic search identity %s independent from formula approval", (id, name, category, volume) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, category, volume });
  expect(searchRoutineProducts(name, 30, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(getRankedProductCandidates(category, 100).some(product => product.id === id)).toBe(false);
});

test("does not add the employee-only Wellage SKU", () => {
  expect(getRoutineLookupProduct("lookup:wellage:1943")).toBeFalsy();
});
