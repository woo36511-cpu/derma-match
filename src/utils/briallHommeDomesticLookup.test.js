import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:0942c250bc7a4afcbb295", "23", "cleanser", "200ml"],
  ["listed:ea95d409182bf8b94c0b5", "30", "toner", "120ml"],
  ["listed:389424c4fa3fc1a913dad", "31", "moisturizer", "120ml"],
  ["listed:d4354d13e6cbda4d8c8cc", "32", "toner", "120ml"],
  ["listed:ffd5de7134c3300f2e27d", "33", "moisturizer", "120ml"],
  ["listed:f10c92502ebe7d8206579", "52", "serum", "50ml"],
  ["listed:f713fce9f2320d2c3ce03", "62", "moisturizer", "120ml"],
])("finds Briall Homme SKU %s by name and size and keeps it out of recommendations", (id, sku, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("product_no")).toBe(sku);
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "cleanser" ? "moisturizer" : "cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:70078933706f066a7228acfb", "listed:1797f8b1b27239efe8557b8b"])(
  "preserves the existing Briall Homme lookup and routine ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
