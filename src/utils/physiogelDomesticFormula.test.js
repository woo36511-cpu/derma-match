import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const dmtFluidId = "listed:f4ad5298561d7ea53df44106";
const cicaFluidId = "listed:0e2c584a3cbc2d44493d4b27";

test("connects the reviewed domestic Physiogel DMT 100ml fluid without changing lookup or recommendation", () => {
  const product = getRoutineLookupProduct(dmtFluidId);
  const formula = formulas[dmtFluidId];
  const query = "피지오겔 DMT 포맨 플루이드 100ml";
  const checkedAt = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({
    id: dmtFluidId, volume: "100ml", category: "moisturizer",
    sourceProductId: "403", listingOnly: true, formulaVerified: false,
    listingUrl: "https://www.physiogel.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=403",
  });
  expect(formula.ingredients).toHaveLength(26);
  expect(formula.ingredients[5]).toBe("1,2-헥산다이올");
  expect(formula.ingredients.at(-1)).toBe("카퍼트라이펩타이드-1");
  expect(readOfficialFormula(null, product, checkedAt)).toEqual(formula);
  expect(readOfficialFormula(null, { ...product, volume: "50ml" }, checkedAt)).toBeNull();
  expect(exactRoutineLookupProducts(query, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("moisturizer", 50).map(candidate => candidate.id)).not.toContain(dmtFluidId);
});

test("keeps the separately identified Physiogel Cica 100ml fluid unlinked", () => {
  const product = getRoutineLookupProduct(cicaFluidId);
  expect(product).toMatchObject({ id: cicaFluidId, volume: "100ml", sourceProductId: "1843" });
  expect(formulas[cicaFluidId]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
});
