import formulas from "../data/verifiedRoutineFormulas.json";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts } from "./routineLookup";
import { makeCurrentRoutineEntry, getCurrentRoutineProduct } from "./currentRoutineReview";

const reviewed = [["listed:d6f295ffa5ce24f2e37cee9f","150ml",23,"https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=110640000058&onlineProdSn=21472"],["listed:048ed0992babfe0e057a14ea","250ml",23,"https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=110640000322&onlineProdSn=24277"],["listed:b8d775d74b3d0e24c7d4bc21","300ml",28,"https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=110640000855&onlineProdSn=63011"]];
test.each(reviewed)("preserves exact domestic Primera search and formula %s", (id, volume, count, sourceUrl) => {
  const row = getRoutineLookupProduct(id);
  const formula = formulas[id];
  const now = Date.parse(formula.checkedAt);
  expect(row).toMatchObject({ id, volume, category: "cleanser", listingOnly: true, listingUrl: sourceUrl });
  expect(exactRoutineLookupProducts(row.name + " " + volume, "cleanser")).toContain(row);
  expect(readOfficialFormula(null, row, now)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.hydrationSignal).toBe(false);
  expect(readOfficialFormula(null, { ...row, volume: "1ml" }, now)).toBeNull();
  expect(products.some(p => p.id === id)).toBe(false);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(row))).toMatchObject({ id });
});

test("keeps independently disclosed peel offers separate and preserves their source order", () => {
  const first = formulas[reviewed[0][0]];
  const second = formulas[reviewed[1][0]];
  expect(first.ingredients).toEqual(second.ingredients);
  expect(first.ingredients[16]).toBe("방울양 배추추출물");
  expect(first.sourceUrl).not.toBe(second.sourceUrl);
  expect(first.volume).not.toBe(second.volume);
});
