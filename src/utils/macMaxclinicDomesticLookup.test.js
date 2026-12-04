import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:b807bb0d0b27f51776621406","cleanser","400ml"],
  ["listed:bff8d0b3fd4f5b8d8c0d2bef","cleanser","110g"],
  ["listed:44fe5cc12278f5b2fe0982a2","cleanser","110g"],
  ["listed:e9538247a01f135f2e650c2b","cleanser","110g"],
  ["listed:6069554a534974bd92c9c912","cleanser","500ml"],
  ["listed:5b92ae9dcd95df7d5dac3a59","cleanser","110g"],
  ["listed:b8786d24dbbda26ace7aae4b","cleanser","110g"],
  ["listed:990709df1d17f9da6fb3113a","cleanser","120g"],
  ["listed:87673dbbe679fd6d7ca39e07","cleanser",null],
  ["listed:ea62f7b511152b15cc156503","toner","320ml"],
  ["listed:943b4959beda20209fa9a68c","toner","300ml"],
  ["listed:e9b77bb29408c9b380fccfd7","toner","300ml"],
  ["listed:7c44f9d71b003aa9f74fa5f0","toner","200ml"],
  ["listed:c560a184738f074f8a9bfe47","toner","100ml"],
  ["listed:1f0b26b29282ea40fb4f7d5d","toner","100ml"],
  ["listed:b905f994d748c9194b7fe6ba","serum","100ml"],
  ["listed:46b08f9d756b645f213f6f86","serum","100ml"],
  ["listed:7267e62b6a35fd56cd031fdf","serum","100ml"],
  ["listed:0ff176724a007201e7200735","serum","100ml"],
  ["listed:7add8cdb9b4eab158ad80da0","serum","100ml"],
  ["listed:6de78202e8e60b036cf140fb","serum","50ml"],
  ["listed:4c0de283e3d0e7ddd4c5739a","serum","130ml"],
  ["listed:e899129cad83c4ac1d2b7a8e","serum","100ml"],
  ["listed:c99ae94cc58512855a07b32b","serum","130ml"],
  ["listed:5131a4470f0e72699833e607","serum","50ml"],
  ["listed:8212953e1e1f8710e1591379","serum","40ml"],
  ["listed:4b3597a019ebb01a858d8394","serum","50ml"],
  ["listed:15dc143baae4fb531748cf33","serum","30ml"],
  ["listed:073769a0cdce4045fc2cf22e","moisturizer","50g"],
  ["listed:fba71296f42cef6eefbe8eba","moisturizer","50ml"],
  ["listed:12c1af99ac7fbacff28f828f","moisturizer","50ml"],
  ["listed:a125b3af5c4db397c02004c7","moisturizer","50ml"],
  ["listed:2d5195c7db12918f82a03d7a","moisturizer","50g"],
  ["listed:bf513f833627c198067ea240","moisturizer","50g"],
  ["listed:ee51b7f33eb91012162e6a59","moisturizer","50g"],
  ["listed:8ab8a192ea3b3c8c1ff10af1","moisturizer","50g"],
  ["listed:3f2803cc039299a92c478889","moisturizer","50ml"],
  ["listed:f8dc4957f66cfe49bd20298d","moisturizer","100ml"],
  ["listed:6aa813e29426a57041db277f","moisturizer","50ml"],
  ["listed:a15c56a618d505f91cf1630d","moisturizer","50ml"],
  ["listed:d23d3a8c3d59f337cbbeaa5c","cleanser","125ml / 30ml"],
  ["listed:b60320015d9c7d5fcb602d1f","cleanser","30매"],
  ["listed:443eb8e7437e160219249d2c","toner","150ml"],
  ["listed:f60b1e59b3d0e993ab1d328c","moisturizer","50ml"],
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

test.each([
  ["listed:e5ae845364600bb94b561bf8","serum"],
  ["listed:1b83dca402c31ca5a8e94b25","cleanser"],
  ["listed:0eeda4873501bad6e591a672","moisturizer"],
  ["listed:f6cf61842e77ed8e1a002144","cleanser"],
  ["listed:64a6bb28c622b25814d6fae3","cleanser"],
  ["listed:9f9fc4fa2ebc5eecd05726a7","cleanser"],
  ["listed:359ad81b82e90a99624fe468","cleanser"],
  ["listed:c4ec2a5d8c26c51cf71786e2","cleanser"],
])("preserves the existing product identity %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,category});
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
