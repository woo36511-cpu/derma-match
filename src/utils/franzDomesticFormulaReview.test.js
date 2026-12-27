import formulas from "../data/verifiedRoutineFormulas.json";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts } from "./routineLookup";
import { makeCurrentRoutineEntry, getCurrentRoutineProduct } from "./currentRoutineReview";

test.each([["listed:3191805423f4918f76813c1b","프란츠 멜리시카 트러블 컨트롤 토너","toner","150ml",41,"https://www.kurly.com/goods/1001546138"],["listed:14cfa7f7ccc430692b6f411f","프란츠 PDRN 엑소좀 부스터 샷","serum","30ml",76,"https://www.kurly.com/goods/1001661960"],["listed:ce642fff3f251d21694e96fa","프란츠 EGF 인텐시브 볼륨 크림","moisturizer","30ml",102,"https://www.kurly.com/goods/1001546145"]])("preserves exact domestic Franz lookup and formula for %s", (id, name, category, volume, count, evidenceUrl) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({id, name, category, volume, listingOnly:true});
  expect(exactRoutineLookupProducts(name + " " + volume, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.evidenceUrl).toBe(evidenceUrl);
  expect(readOfficialFormula(null, {...product, volume:"999ml"}, Date.parse(formula.checkedAt))).toBeNull();
  expect(products.some(item => item.id === id)).toBe(false);
});
test("does not infer the 30ml Meli-Cica formula from the 150ml bottle", () => {
  const id = "listed:7eab5bc2346fa0cd75eb38c4";
  expect(formulas[id]).toBeUndefined();
  expect(readOfficialFormula(null,getRoutineLookupProduct(id))).toBeNull();
});
