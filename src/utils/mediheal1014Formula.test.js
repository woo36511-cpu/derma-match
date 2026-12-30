import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "lookup:mediheal:1014";
const name = "메디힐 마데카소사이드 모공 리페어 세럼";
const now = Date.parse("2026-12-30T12:50:08Z");

test("connects the exact domestic Mediheal 1014 40ml formula without granting recommendation", () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id, name, category:"serum", volume:"40ml", officialUrl:"https://www.medihealshop.com/product/%EB%A7%88%EB%8D%B0%EC%B9%B4%EC%86%8C%EC%82%AC%EC%9D%B4%EB%93%9C-%EB%AA%A8%EA%B3%B5-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%84%B8%EB%9F%BC-40ml/1014/"});
  expect(searchRoutineProducts(name, 30, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, now);
  expect(formula).toEqual(formulas[id]);
  expect(formula.ingredients).toHaveLength(48);
  expect(formula.ingredients[21]).toBe("마데카소사이드(205 ppm)");
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("3096cc6bdfc2172c1e4c66236b408b2ffb1359802829fd2f7d8eefce97074f0f");
  expect(createHash("sha256").update(JSON.stringify([formula.name,formula.category,formula.volume,formula.sourceUrl,formula.ingredients])).digest("hex")).toBe("5fca090947a5c9e5eaed215f52221c6522122f8c4d32d2b8290415c313c3dcca");
  expect(getRankedProductCandidates("serum", 5).some(p => p.id === id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
  expect(readOfficialFormula(null, {...product, volume:"50ml"}, now)).toBeNull();
  expect(readOfficialFormula(null, {...product, officialUrl: getRoutineLookupProduct("lookup:mediheal:955").officialUrl}, now)).toBeNull();
});
