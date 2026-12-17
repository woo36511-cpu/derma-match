import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct } from "./routineLookup";

test.each([
  ["listed:a47361f8ada5a8000da89e5c", "cleanser"],
  ["listed:2c2907e8fd142b42fc38251c", "cleanser"],
])("keeps the existing OFBASE saved lookup %s", (id, category) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오브베이스", category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
});
