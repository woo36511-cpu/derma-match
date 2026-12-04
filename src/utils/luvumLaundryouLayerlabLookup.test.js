import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:4495887ba97352ff99b4000f","cleanser","200ml"],
  ["listed:94f7cffc00b5c17ec528a373","cleanser","500ml"],
  ["listed:d45d85be9db5bae20414458d","cleanser","10매"],
  ["listed:be925f13019297547802c969","toner","60매"],
  ["listed:f04702eb3a2b5261afd6ca96","toner","300ml"],
  ["listed:fc423ac0ec6fa02ae1fd3a19","toner","60매"],
  ["listed:71a16856307b1d166dc1d5b1","serum","30ml"],
  ["listed:4cdd6faf0374f2e37032d166","serum","50ml"],
  ["listed:5589133fecc1a7c455c71853","serum","30ml"],
  ["listed:5bc3afcc8b5bbd482af4c603","serum","30ml"],
  ["listed:fbe9d31016f9a5f0e76c6e03","serum","30ml"],
  ["listed:43b894caab075fc2fc310f3d","serum","30ml"],
  ["listed:3147fa68f591af86491d213b","serum","30ml"],
  ["listed:d0675af2c343c97a3e1f7b62","serum","80ml"],
  ["listed:595754e14a67d690f23daead","moisturizer","70ml"],
  ["listed:e995750634037b35daabcc17","moisturizer","150ml"],
  ["listed:a29f848375de779e50e74e26","moisturizer","50ml"],
  ["listed:ee76ff34727a1e3f611d0b65","moisturizer","50ml"],
  ["listed:8acea1366881d5ab8df1b3d0","cleanser","160g"],
  ["listed:5666f0bca6d236086dff4faf","cleanser","50g"],
  ["listed:88e11a906eccc62859a9bf3d","cleanser",null],
  ["listed:4d983f58f9f53e60c47844a5","toner",null],
  ["listed:e6c6a4a61871a04def4c1df3","toner","100g"],
  ["listed:cd8683bd33e9a0eaecd5f528","toner","100g"],
  ["listed:d7e4d0359ffea8be6ac858a4","toner","85g"],
  ["listed:d87f0faf50e87d8d7ba17ab3","serum","30g"],
  ["listed:7973186bfd33a180ef4d0fa7","moisturizer","50g"],
  ["listed:f8e44535048b8a8b8b7c30fa","cleanser","70ml"],
  ["listed:8e0786808ab42a05b46a3c8c","cleanser","150ml"],
  ["listed:1fb87d69afb8b0b8747566d0","cleanser","70ml"],
  ["listed:12a899c7dc0897381ceb3c1b","cleanser","200ml"],
  ["listed:e74115532e4df2bc58324eef","toner","100ml"],
  ["listed:83e3fbd6a1dac9c90521c80f","serum","50ml"],
  ["listed:04bb779ebd462dfaebe815cc","serum","100ml"],
  ["listed:5b291accc78daac494eb0da9","serum","30ml"],
  ["listed:11aec62527bce5ad14fa6b16","serum","20ml"],
  ["listed:4152ec9c1344ca42c994268a","serum","50ml"],
  ["listed:387077c494230d3e4d5e7f8b","serum","28ml"],
  ["listed:d2284589dfa618f7e96ff2f0","moisturizer","60ml"],
  ["listed:ea971401f3f479b7f6678497","moisturizer","100ml"],
  ["listed:347ce424f92eb6c421493ab6","moisturizer","50ml"],
  ["listed:8da0ee841953f25b2f3c619b","serum","20ml"],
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

test.each(["listed:00892f042d9b41089f987607", "listed:b9568cda76729bc2688e7620", "listed:87cee6f6c66e484b373bfa92"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
