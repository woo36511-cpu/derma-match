import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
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
  "preserves the existing domestic Arencia search identity %s without recommendation approval",
  (id, name, category, volume, sourceProductId) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({ id, name, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
    expect(exactRoutineLookupProducts(name, category)).toEqual([item]);
    expect(searchRoutineProducts(name, 30, false, [category]).matches).toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(getRankedProductCandidates(category, 5).some(p => p.id === id)).toBe(false);
  }
);

test("preserves both the historical and current domestic name of Arencia SKU 182", () => {
  expect(exactRoutineLookupProducts("아렌시아 PDRN 히알루로닉 수분 패드", "toner")).toEqual([getRoutineLookupProduct("listed:fbaee5ec8252f94c2c5617f4")]);
});

// The independently reviewed exact SKU 148 and 182 disclosures do not approve recommendations.
test.each(["listed:b7352ed56fdb0674a07f48a0", "listed:fbaee5ec8252f94c2c5617f4"])(
  "reads only the reviewed exact domestic formula for %s",
  id => { expect(formulas[id]).toBeTruthy(); expect(readOfficialFormula(null, getRoutineLookupProduct(id), Date.parse("2026-12-31T08:50:50Z"))).toEqual(formulas[id]); }
);

test("exposes only the reviewed 50-sheet domestic SKU 195 formula, without recommendation approval", () => {
  const id = "listed:19d7b071641ec8f31f070ef9";
  const item = getRoutineLookupProduct(id);
  const reviewedAt = Date.parse("2026-12-30T03:42:00Z");
  const formula = readOfficialFormula(null, item, reviewedAt);
  expect(formula).toEqual(formulas[id]);
  expect(formula).toMatchObject({
    name: item.name, category: "cleanser", volume: "50매",
    sourceUrl: "https://arencia.co.kr/product/detail.html?cate_no=72&display_group=1&product_no=195", checkedAt: "2026-12-30T03:42:00Z"
  });
  expect(formula.ingredients).toHaveLength(31);
  expect(createHash("sha256").update(JSON.stringify([
    formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients
  ])).digest("hex")).toBe("0b129508e5f15e38d128e6b8c82f486ac614cf7cb6c788e7255d713ddb843305");
  expect(readOfficialFormula(null, { ...item, volume: "90매" }, reviewedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...item, sourceMarket: "US" }, reviewedAt)).toBeNull();
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});
