import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  [
    "listed:7f3740ae97e77850c23a0c77",
    "cleanser",
    "40g",
    "https://www.ineltree.co.kr/goods/goods_view.php?goodsNo=1000000690"
  ],
  [
    "listed:b23583ffb0981f955cba1793",
    "toner",
    "200ml",
    "https://www.ineltree.co.kr/goods/goods_view.php?goodsNo=1000000692"
  ],
  [
    "listed:3b389fb35298ad4887a6332b",
    "serum",
    "2ml×7병",
    "https://www.ineltree.co.kr/goods/goods_view.php?goodsNo=1000000694"
  ],
  [
    "listed:89458cf8cb287b8afafbad92",
    "moisturizer",
    "200ml",
    "https://barber501.com/product/detail.html?product_no=32"
  ],
  [
    "listed:a0494e503004a626cf07bad9",
    "moisturizer",
    "200ml",
    "https://barber501.com/product/detail.html?product_no=119"
  ]
])("connects %s to adult facial search and routine recording", (id, category, volume, listingUrl) => {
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
  ["listed:25582b7667e712004009543f", "serum", "A000000214852"],
  ["listed:9481c7218d697118b89b92ce", "serum", "A000000214850"],
  ["listed:7008621f141ad5e5a0744f2d", "serum", "A000000214999"],
  ["listed:3c5c0e8c91069e2e511a2456", "serum", "A000000215000"],
  ["listed:6217916b70f658dc6c4b2d3a", "toner", "A000000149122"],
])("preserves the existing exact search and saved routine lookup for %s", (id, category, retailerId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(new URL(product.listingUrl).searchParams.get("goodsNo")).toBe(retailerId);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
