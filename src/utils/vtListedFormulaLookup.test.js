import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:da915d1f1cb47bee93fb1c4b", "50ml", 47],
  ["listed:3cd85b4e973849240336029f", "50ml", 30],
  ["listed:28a29437994c3f1e46268093", "50ml", 55],
  ["listed:99eefd5f35e5bc35eae3180f", "30ml", 31],
  ["listed:3e83fc85c61860aaa591f949", "30ml", 43],
  ["listed:5bc394a7fc70dd3b9c7b6dbb", "30ml", 60],
])("publishes the exact domestic VT disclosure for %s without recommendation approval", (id, volume, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "serum", listingOnly: true, formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(exactRoutineLookupProducts(product.name, "serum")).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T01:00:00Z"));
  expect(formula).toMatchObject({ volume, hydrationSignal: false });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, Date.parse("2026-12-11T01:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:f664954fef03fbf7e0ef58ec", "cleanser", "80ml", 44, false],
  ["listed:1e66621dba1ec620f7fe8f94", "moisturizer", "15ml", 88, false],
  ["listed:246431013004ed71df61826f", "moisturizer", "50ml", 40, true],
])("publishes the exact domestic VT cleanser or moisturizer disclosure for %s", (id, category, volume, ingredientCount, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T01:00:00Z"));
  expect(formula).toMatchObject({ volume, hydrationSignal });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "1000ml" }, Date.parse("2026-12-11T01:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:d84db7c04be7db1a8e42a267", "lookup:vt:1914", "moisturizer", "15ml", 88, false],
  ["listed:f1d7dc2f05c6e31fb83f0080", "lookup:vt:1843", "moisturizer", "50ml", 61, true],
  ["listed:fb6b5441dc58f8d59e7654be", "lookup:vt:1415", "toner", "200ml", 27, true],
  ["listed:9b218edd9dd18b87c656084e", "lookup:vt:1825", "toner", "250ml", 26, true],
  ["listed:cae67a67a71e6af10da626bb", "lookup:vt:1843", "moisturizer", "50ml", 61, true],
  ["listed:837ae91def8ff1054e80365a", "lookup:vt:1031", "serum", "15ml", 59, false],
  ["listed:689eb65cb531bb63d20c3bdb", "lookup:vt:2312", "cleanser", "200ml", 43, false],
  ["listed:c5cf5aa908dfd2bf055fafdf", "listed:99eefd5f35e5bc35eae3180f", "serum", "30ml", 31, false],
  ["listed:d0621abb9545ae3cd4829758", "listed:358a24bbf3af56c08945b869", "serum", "50ml", 43, false],
])("reuses reviewed domestic catalog formula for listed VT promotion %s without changing its experience ID", (id, formulaLookupId, category, volume, ingredientCount, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, formulaLookupId, category, volume, listingOnly: true, formulaVerified: false });
  expect(product.experienceLookupId).toBeUndefined();
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T03:00:00Z"));
  expect(formula).toMatchObject({ category, volume, hydrationSignal });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/product/1" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:2779877fadfe95df22580931", "15ml"],
  ["listed:35f933401911aa3610f156cb", "30ml"],
])("keeps the unresolved VT listing %s searchable but formula-unpublished", (id, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
});


test("keeps the existing VT retail ID and 44-ingredient formula when official SKU 981 is discovered", () => {
  const id = "listed:f664954fef03fbf7e0ef58ec";
  const product = getRoutineLookupProduct(id);
  expect(getRoutineLookupProduct("lookup:vt:981")).toBe(product);
  expect(product.experienceLookupId).toBeUndefined();
  expect(product).toMatchObject({
    id, category: "cleanser", volume: "80ml", listingOnly: true,
    listingUrl: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000203872",
    officialUrl: "https://vt-cosmetics.com/product/detail.html?cate_no=26&display_group=1&product_no=981",
  });
  expect(exactRoutineLookupProducts("브이티 리들샷 클렌저 80ml", "cleanser")).toEqual([product]);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-11T01:00:00Z")).ingredients).toHaveLength(44);
});
