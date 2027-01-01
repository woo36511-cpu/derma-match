import { createHash } from "crypto";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("connects the exact Korean VT matcha layer serum 30ml without approving recommendation", () => {
  const id = "lookup:vt:2289";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name: "브이티 말차 시카 레이어 세럼",
    category: "serum",
    volume: "30ml",
    officialUrl: "https://www.vt-cosmetics.com/product/detail.html?product_no=2289",
  });
  expect(exactRoutineLookupProducts(product.name, "serum")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const checkedAt = Date.parse("2026-12-30T23:54:52Z");
  const formula = readOfficialFormula(null, product, checkedAt);
  expect(formula).toEqual(publishedFormulas[id]);
  expect(formula.ingredients).toHaveLength(39);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("85306cd6ad26de0a0e00e7fe5d57ad3e578fb3b827a0c338acdecf03c7dd1886");
  expect(formula.evidenceUrl).toBe("https://vt-cosmetics.com/product/detail.html?product_no=2289");
  expect(readOfficialFormula(null, { ...product, volume: "60ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...product, sourceMarket: "US" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("serum", 30).map(candidate => candidate.id)).not.toContain(id);
});
