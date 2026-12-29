import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["lookup:arencia:202", "아렌시아 비타민 C 글루타치온 부스터 샷 에센스", "serum", "95ml"],
  ["lookup:fully:463", "풀리 포어 펩타이드 피지 멜팅 크림 투 오일", "cleanser", "50ml"],
])("preserves verified domestic search and routine identity for %s", (id, name, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, volume });
  expect(searchRoutineProducts(name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(category, 100).some(candidate => candidate.id === id)).toBe(false);
});

test("keeps the rinse-off melting cream out of leave-on results and avoids a second listing", () => {
  expect(searchRoutineProducts("풀리 포어 펩타이드 피지 멜팅 크림 투 오일", 30, false, ["moisturizer"]).matches
    .some(product => product.id === "lookup:fully:463")).toBe(false);
  expect(getRoutineLookupProduct("lookup:fully:881")).toBeFalsy();
});
