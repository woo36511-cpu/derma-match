import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:61cb9d3c6a2415106537a5e3","serum","50ml"],
  ["listed:8e6fb5c464b1fa66b3a31114","serum","30ml"],
  ["listed:2c417c3269b95a9064bda8b3","serum","75ml"],
  ["listed:d63780f7ee685502fb71bba7","moisturizer","50ml"],
  ["listed:71782305418dcc68cab8d50f","toner","50ml"],
  ["listed:7df2063c49aa202ba3596843","toner","150ml"],
  ["listed:5b61dde942324f261a960bce","cleanser","150ml"],
  ["listed:fef10e0b70fd7d0d37a33040","cleanser","125ml"],
  ["listed:b2e30555d1e2f6ae5d164635","serum","30ml"],
  ["listed:fb06ec75d40da5b1716df1e3","cleanser","200ml"],
  ["listed:30d9c054382e306abbaca695","toner","150ml"],
  ["listed:dd631ec2e807c29249b3db86","moisturizer","75ml"],
  ["listed:097b917ec63dd76cbadf4adc","moisturizer","50ml"],
  ["listed:07c92f71d18c90b32cf234df","moisturizer","75ml"],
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

test.each(["listed:2a239bf21653d58f608fb570","lookup:lubelle:30","lookup:lubelle:42"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
