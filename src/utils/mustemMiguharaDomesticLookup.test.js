import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:693fe157dff170056cb71009","cleanser","1000g"],
  ["listed:c11a70429175627b033d8137","toner","60매"],
  ["listed:e6cd8910be01cb051e46ebe2","serum","50ml"],
  ["listed:4f0305136b0124ccd6bd3df3","serum","50ml"],
  ["listed:47e7859956282f0a1ddc3870","serum","200ml"],
  ["listed:49008cd90aa4db9ffbd9b258","serum","5ml"],
  ["listed:1cf21ad0845f0e42373664b9","moisturizer","100g"],
  ["listed:ccbd503e6dc86e1b28aa7501","cleanser","200ml"],
  ["listed:390291cdc53f1597d722883d","toner","400ml"],
  ["listed:a7d9ad60ef4107f63c8974ed","serum","35ml"],
])("the domestic listing %s is searchable and available for routine recording", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.volume).toBe(volume ?? undefined);
  const query = volume ? product.name + " " + volume : product.name;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:90e57f92d65f6d849da8c391","listed:62ce0efe1812a8ba9a86eae4","listed:603d6ead594b53916bccc608","lookup:miguhara:668"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
