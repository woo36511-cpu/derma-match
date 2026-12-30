import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

test("publishes only the exact reviewed 100ml Korean Sidmool propolis serum declaration", () => {
  const id = "lookup:sidmool:76900";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name: "시드물 아크바이TM 프로폴리스세럼", category: "serum", volume: "100ml", officialUrl: "https://www.sidmool.com/shop/shopdetail.html?branduid=76900" });
  const checkedAt = Date.parse("2026-12-30T05:51:30Z");
  const formula = readOfficialFormula(null, item, checkedAt);
  expect(formula).toEqual(formulas[id]);
  expect(formula.ingredients).toHaveLength(29);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("49ba743ea891cf50cb2c0d7466e6b622cfad451ad29896dd57af499ed668144d");
  expect(formula.ingredients[0]).toBe("프로폴리스추출물(85%,국내산)");
  expect(formula.ingredients[7]).toBe("타임추출물(구명칭:선백리향추출물)");
  expect(readOfficialFormula(null, { ...item, volume: "110ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...item, sourceMarket: "US" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...item, officialUrl: item.officialUrl + "0" }, checkedAt)).toBeNull();
  expect(searchRoutineProducts(item.name, 30, false, ["serum"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
  expect(getRankedProductCandidates("serum", 5).some(p => p.id === id)).toBe(false);
});

test("keeps the already reviewed Sidmool 183 former-name annotation and hash unchanged", () => {
  const id = "lookup:sidmool:183";
  const item = getRoutineLookupProduct(id);
  const checkedAt = Date.parse(formulas[id].checkedAt);
  const formula = readOfficialFormula(null, item, checkedAt);
  expect(formula).toBe(formulas[id]);
  expect(formula.ingredients).toContain("쇠비름추출물(구명칭:마치현추출물)");
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

test("does not relax live unreviewed ingredient validation", () => {
  const product = { name: "아누아 검증용", category: "serum", volume: "30ml" };
  const checkedAt = "2026-12-30T05:51:30Z";
  const evidence = { ...product, checkedAt, hydrationSignal: true, sourceUrl: "https://www.anua.kr/product/detail.html?product_no=123" };
  // Valid baseline uses the configured domestic API host.
  const valid = { ...evidence, sourceUrl: "https://anua.kr/product/detail.html?product_no=123", ingredients: ["정제수"] };
  expect(readOfficialFormula(valid, product, Date.parse(checkedAt))).toMatchObject({ name: product.name });
  for (const ingredient of ["타임추출물(구명칭:선백리향추출물)", "정제수:기타", "<script>"]) {
    expect(readOfficialFormula({ ...valid, ingredients: [ingredient] }, product, Date.parse(checkedAt))).toBeNull();
  }
});
