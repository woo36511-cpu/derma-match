import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:30f3698ad43504633acba8be","serum","12ml"],
  ["listed:c65f4ca0b3b7423650a80ed5","moisturizer","50ml"],
  ["listed:3df9fa075512a1d323012401","moisturizer","50g"],
  ["listed:2120fd9e68133adf1330e746","serum","100ml"],
  ["listed:97cd73bb119c03cabd1f34b6","moisturizer","100ml"],
  ["listed:2d67a61dafe9828b2471a55b","serum","30ml"],
  ["listed:dd2107a745ea33a747da7754","serum","30ml"],
  ["listed:87f1aa3840801ced272a410e","serum","30ml"],
  ["listed:634b1db5dcab12ab45ff9378","moisturizer","50ml"],
  ["listed:7892a191c1f789785820e068","serum","30ml"],
  ["listed:67397fc069884ede1b49f69c","cleanser","150ml"],
  ["listed:6b95c6ddd0818921cd24a18f","toner","250ml"],
  ["listed:0859a561d9125606dd688de2","serum","100ml"],
  ["listed:801bddd5fd74e6fd9893e884","moisturizer","150ml"],
  ["listed:61ae7251e5805f20b73948cd","serum","100ml"],
  ["listed:145bae775a8b97386db7d1e1","moisturizer","100ml"],
  ["listed:2a6a34be570285adde5239b9","serum","100ml"],
  ["listed:55bb8ed933296f2aaf6733f8","moisturizer","80ml"],
  ["listed:61726839791c1742b035f779","serum","80ml"],
  ["listed:dbcc8248c748adec85309bc7","cleanser","150ml"],
  ["listed:3152bc8b54a754ccb496ad44","serum","50ml"],
  ["listed:8f011446cd7ad6f566e23d6c","serum","30ml"],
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

test.each(["listed:27e089a710cfa584bce7be22", "listed:939ada3c6176a7b733509a7b", "lookup:medipeel:1224", "lookup:medipeel:4332"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
