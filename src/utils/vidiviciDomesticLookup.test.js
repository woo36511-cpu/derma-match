import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:8fdbf271e8b7a62fdbad229e", "비디비치 뉴오더 퓨어 밸런싱 토너", "120ml", "https://www.ssg.com/item/itemView.ssg?itemId=1000031172503&salestrNo=1002&siteNo=6009"],
  ["listed:43bf2b1c092cf094db40ec30", "비디비치 블루 베리어 에센스 인 토너", "200ml", "https://shinsegaemall.ssg.com/item/itemView.ssg?itemId=1000843101876&salestrNo=6005&siteNo=6004"],
])("keeps %s searchable as an unverified domestic listing", (id, name, volume, listingUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, brand: "비디비치", category: "toner", volume, listingUrl, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(`${name} ${volume}`, "toner")).toEqual([product]);
  expect(searchRoutineProducts(name, 12, false, ["toner"]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
