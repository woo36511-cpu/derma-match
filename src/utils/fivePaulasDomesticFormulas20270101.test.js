import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import { expectExactBasicCareTransition } from "./domesticFormulaApprovalTransitionTestHelper";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  {
    "id": "listed:372740c483915226c81fc5f2",
    "category": "serum",
    "volume": "30ml",
    "count": 39,
    "formulaHash": "ba2635211de7ecb137e52825b637ffedd7e8cfd2390fabb27301a6dda61b03e3",
    "ingredientHash": "29a58908a9b1bfb178dad2badacb2eb88bc6ecb65d574153f40652ad4448f1e9",
    "checkedAt": "2026-12-31T21:50:36Z"
  },
  {
    "id": "listed:77aca3f5dcd4c3b580e24c8b",
    "category": "moisturizer",
    "volume": "60ml",
    "count": 36,
    "formulaHash": "73a21d81e631f01330248d495138f6025125d02df781d98b063ceb1f36a44424",
    "ingredientHash": "ddca6e00dd4cf3149d18809ed9798ea65e8b24dae3870078a85472ce5c9c7a63",
    "checkedAt": "2026-12-31T21:50:36Z"
  },
  {
    "id": "listed:76fe4d590a9e8e6eb61f5f60",
    "category": "moisturizer",
    "volume": "60ml",
    "count": 31,
    "formulaHash": "807d9804295f292b82dd2397eb36b53ac6b491f69e4f5d8446fd9e9bde1cfa15",
    "ingredientHash": "5ee2394aecb73511876281029dc9be904dd29c44e9e5ff75707531e7680dfb50",
    "checkedAt": "2026-12-31T21:50:36Z"
  },
  {
    "id": "listed:4a21f63da476ecfc6e94e8ec",
    "category": "toner",
    "volume": "118ml",
    "count": 46,
    "formulaHash": "586854a4143f32a7ce0aebc4b4139d4ef34eaefcd093d29edb5331dca84b51a1",
    "ingredientHash": "5cf02e172c218bcd2fe2cfb3094dd68790c4e482421bb419fc1c0c7f025cf074",
    "checkedAt": "2026-12-31T21:50:36Z"
  },
  {
    "id": "listed:b8f77560d2abd8a00fb349e8",
    "category": "toner",
    "volume": "118ml",
    "count": 24,
    "formulaHash": "c2c7d7f7ec18e5f509620f987c6164599d74d7a99415f1525c3f8144cd56f151",
    "ingredientHash": "76b2f36643bc0e872154dadee484b32878da557007f13e44c1612309b0602ba4",
    "checkedAt": "2026-12-31T21:50:36Z"
  }
];
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

test.each(reviewed)("preserves the exact domestic ordered formula and lookup identity for $id", async ({id, category, volume, count, formulaHash, ingredientHash, checkedAt}) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  const source = sources[id];
  const now = Date.parse(checkedAt);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false, officialUrl: source.officialUrl, sourceProductId: source.sourceProductId });
  expect(exactRoutineLookupProducts(formula.name, category)).toContain(product);
  expect(searchRoutineProducts(formula.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formula.checkedAt).toBe(checkedAt);
  expect(formula.ingredients).toHaveLength(count);
  expect(hash(formula.ingredients)).toBe(ingredientHash);
  expect(hash([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).toBe(formulaHash);
  expect(readOfficialFormula(null, product, now)).toEqual(formula);
  expect(readOfficialFormula(null, product, now - 300_001)).toBeNull();
  expect(readOfficialFormula(null, {...product, volume: "999ml"}, now)).toBeNull();
  expect(readOfficialFormula(null, {...product, sourceMarket: "US"}, now)).toBeNull();
  const slot = category === "moisturizer" ? "cream" : category;
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(slot, level).some(p => p.id === id)).toBe(false);
  await expectExactBasicCareTransition(id, slot, formula);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});


// Replay one exact real proposal row without changing the live approval ledger.
test("an independently approved exact formula can enter only the limited basic-care path", async () => {
  const record = {
  "lookupId": "listed:4a21f63da476ecfc6e94e8ec",
  "formulaHash": "586854a4143f32a7ce0aebc4b4139d4ef34eaefcd093d29edb5331dca84b51a1",
  "status": "reviewed_basic",
  "name": "폴라초이스 리지스트 항산화 토너-중건성",
  "volume": "118ml",
  "sourceUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/767.html",
  "checkedAt": "2026-12-31T21:50:36Z",
  "sourceClass": "official_domestic_product_page",
  "manufacturerPurpose": "검수된 제품군에 따른 데일리 기본관리 분류 (효능 실측 아님)",
  "hydrationLevel": null,
  "texture": null,
  "tolerability": "unconfirmed",
  "sensitivitySafe": false,
  "scope": "general_adult_daily_formula_toner",
  "limitations": "검수된 국내 제품군·전성분 기준의 일반 성인 데일리 기본관리 후보. 실제 사용감, 세정력, 수분감, 개인 내약성 및 효능은 미확인.",
  "dailyReview": {
    "version": "daily_basic_minimum_v1",
    "lookupId": "listed:4a21f63da476ecfc6e94e8ec",
    "formulaHash": "586854a4143f32a7ce0aebc4b4139d4ef34eaefcd093d29edb5331dca84b51a1",
    "sourceUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/767.html",
    "faceBasis": "verified_daily_category_inference",
    "roleBasis": "verified_daily_category_inference",
    "format": "leave_on_category_inference",
    "directionsBasis": "not_required_for_daily_eligibility",
    "volumeBasis": "verified_match",
    "functionalLabelStatus": "unknown",
    "cautionIngredients": [],
    "measuredPerformance": false,
    "measuredTolerability": false,
    "limitations": "검수된 국내 제품군·전성분 기준의 일반 성인 데일리 기본관리 후보. 실제 사용감, 세정력, 수분감, 개인 내약성 및 효능은 미확인."
  }
};
  await expectExactBasicCareTransition(record.lookupId, "toner", formulas[record.lookupId], [record]);
});
