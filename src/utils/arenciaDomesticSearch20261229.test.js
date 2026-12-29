import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  [
    "listed:b7352ed56fdb0674a07f48a0",
    "아렌시아 포어 멜트 모찌 클렌징 오일",
    "cleanser",
    "200ml",
    "148"
  ],
  [
    "listed:19d7b071641ec8f31f070ef9",
    "아렌시아 포어 멜트 클렌징 오일 패드",
    "cleanser",
    "50매",
    "195"
  ],
  [
    "listed:fbaee5ec8252f94c2c5617f4",
    "아렌시아 PDRN 히알루로닉 딥 하이드레이션 패드",
    "toner",
    "90매",
    "182"
  ]
])(
  "preserves the existing domestic Arencia search identity %s without formula or recommendation approval",
  (id, name, category, volume, sourceProductId) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({ id, name, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
    expect(exactRoutineLookupProducts(name, category)).toEqual([item]);
    expect(searchRoutineProducts(name, 30, false, [category]).matches).toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(readOfficialFormula(null, item)).toBeNull();
    expect(getRankedProductCandidates(category, 5).some(p => p.id === id)).toBe(false);
  }
);

test("preserves both the historical and current domestic name of Arencia SKU 182", () => {
  expect(exactRoutineLookupProducts("아렌시아 PDRN 히알루로닉 수분 패드", "toner")).toEqual([getRoutineLookupProduct("listed:fbaee5ec8252f94c2c5617f4")]);
});
