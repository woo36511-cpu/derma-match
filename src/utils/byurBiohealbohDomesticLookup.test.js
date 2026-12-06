import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:65cea858d2e310beffcc1365","cleanser","200ml","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=130"],
  ["listed:2417d9b56b2d5a4f1a54efd1","toner","145ml","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=113"],
  ["listed:113e26d16cd9cc39ca6b7eef","toner","145ml","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=114"],
  ["listed:8fda58f6555bdcc5fb361ba5","toner","145ml","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=115"],
  ["listed:acd07e9c58f7721608f4630f","toner","145ml","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=111"],
  ["listed:f480d870ee83e0eb3ba536e0","serum","30g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=136"],
  ["listed:b28347ae0de78bd08ce8a91c","serum","30g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=137"],
  ["listed:49c9c36b0a1ccb97e1418805","serum","30g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=138"],
  ["listed:9c49af8aafbe8a435f27509a","serum","30g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=112"],
  ["listed:7ebb15cba4a4b1f0ecbb89f7","moisturizer","50g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=139"],
  ["listed:8a7e2ec55a24f228a2fc812b","moisturizer","50g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=140"],
  ["listed:cb64aa9cec1208d8e367180d","moisturizer","50g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=141"],
  ["listed:24b3565081bad751ff326560","moisturizer","50g","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=110"],
  ["listed:a42de81e7bc8d3d190e7d7a6","toner","70매","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=34"],
  ["listed:495eb99a7fc3cce25b79437a","toner","70매","https://byur.com/product/detail.html?cate_no=1&display_group=23&product_no=36"],
  ["listed:1da18001ef49b960e8700b55","moisturizer","150ml","https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000203247"],
  ["listed:e718daabaf3264e59b21a8b1","moisturizer","100ml","https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=100000100010016&goodsNo=A000000252600"],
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
  ["listed:5d96714ba3adf9db64ee4f43","cleanser"],
  ["listed:e5b517ed6c147f0552821d79","moisturizer"],
  ["listed:4d2cd77beddc0c23ebafe62a","toner"],
  ["listed:e72797d535d3204eeb13662c","moisturizer"],
])("preserves the existing ID and saved routine lookup for %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
