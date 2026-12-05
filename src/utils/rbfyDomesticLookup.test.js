import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:72365b64fcceb1f6592b935d","cleanser","150ml"],
  ["listed:cb37679dabb77cb777b904f2","cleanser","340ml"],
  ["listed:16705d9dccc34f772f38bad3","cleanser","155ml"],
  ["listed:7c4e4f750bcf9c75fd13dc51","cleanser","200ml"],
  ["listed:fd487b6094c09b96979c561b","toner","300ml"],
  ["listed:068ccf184163c041efd942fa","toner","50ml"],
  ["listed:5ce02b410f5d93fb20817ee6","toner","60매 / 140ml"],
  ["listed:c14d31a582d506a1af69deb2","serum","30ml"],
  ["listed:4b35b55850f77b135d33bca5","moisturizer","150ml"],
  ["listed:764ba1f8b5265aa87f0b7c79","moisturizer","500ml"],
  ["listed:52b891537756b5fd6836f154","moisturizer","100ml"],
  ["listed:9d02341024fcf4ea5a130179","moisturizer","80ml"],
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
  "listed:49056b9624f718b78bf040d6",
  "listed:bf5d74f28a562526d3364ef2",
  "listed:ab5fe5275fe01117a49e7860",
])("the existing Rbfy retail lookup ID %s still resolves exactly", id => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand: "리바이포유" });
  expect(exactRoutineLookupProducts(product.name, product.category)).toEqual([product]);
});
