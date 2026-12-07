import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:116c658a32f5d920f6084954","cleanser","120ml"],
  ["listed:22a9bfd13edc7a9da63e2d16","toner","250ml"],
  ["listed:19ded56a7521e3868cb1b574","serum","40ml"],
])("the domestic listing %s is searchable and available for routine recording", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.volume).toBe(volume ?? undefined);
  const query = volume ? product.name + " " + volume : product.name;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const expectedFormula = id === "listed:19ded56a7521e3868cb1b574" ? publishedFormulas["lookup:mediheal:957"] : null;
  expect(readOfficialFormula(null, product)).toBe(expectedFormula);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:af19dc7db0fedaf4de5c043f", "lookup:merryplanet:65", "lookup:merryplanet:66", "lookup:merryplanet:67"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);

test("the existing Mediheal tea tree serum alias still resolves to the same product", () => {
  const product = getRoutineLookupProduct("lookup:mediheal:1862");
  expect(product).toBe(getRoutineLookupProduct(124));
  expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
});
