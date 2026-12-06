import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:b05053fa2ad9b862f229c6ea","moisturizer","100ml","https://www.badskin.co.kr/product/detail.html?product_no=128"],
  ["listed:b5f0f6e93a575d3d2c81e9d9","serum","50ml","https://www.badskin.co.kr/product/detail.html?product_no=130"],
  ["listed:25028040a30970fbd16c3124","cleanser","100ml","https://www.badskin.co.kr/product/detail.html?product_no=131"],
  ["listed:904e553c2accc5d323e33483","moisturizer","100ml","https://www.badskin.co.kr/product/detail.html?product_no=133"],
  ["listed:2beb4805aeeb655401749e96","cleanser","100ml","https://www.badskin.co.kr/product/detail.html?product_no=134"],
  ["listed:dd4bbf3568ea26227bf83887","serum","30ml","https://www.badskin.co.kr/product/detail.html?product_no=151"],
  ["listed:32e4939cba070194e9932302","toner","150ml","https://vancor.co.kr/product/detail.html?product_no=9"],
  ["listed:bd1cc46deaec8e5d6d6a3024","moisturizer","150ml","https://vancor.co.kr/product/detail.html?product_no=10"],
  ["listed:9f67cb9c71b507430280c369","cleanser","120ml","https://vancor.co.kr/product/detail.html?product_no=94"],
  ["listed:9614590bd7eee89f5ebe5312","serum","50ml","https://vancor.co.kr/product/detail.html?product_no=159"],
])("registers %s for its Korean size and search category", (id, category, volume, listingUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  const query = product.name + " " + volume;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:93243d112130e67a098c7985","serum"],
  ["listed:e1ae31fe8287322bb0dd1fe0","serum"],
  ["listed:8159d87b5fdec69f806ffa38","toner"],
])("preserves the existing ID and saved routine lookup for %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
