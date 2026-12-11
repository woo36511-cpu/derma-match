import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:328f6bad9f6d529e135f12b4","시그닉 펩타이드 더블 이펙트 세럼","serum","30ml","9"],
  ["listed:46b9494cfbfae56f2fb22595","시그닉 펩타이드 바운스 업 크림","moisturizer","50ml","10"],
  ["listed:054eb0d67b622245b521cc3b","시그닉 펩타이드 포어 리뉴 패드","toner","70매","11"]
])("registers the SIGNIQ domestic product %s for search and routines", (id, name, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(product.image).toMatch(/^https:\/\/ecimg\.cafe24img\.com\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
