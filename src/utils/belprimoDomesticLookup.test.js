import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:c54981afd420071bee0600", "cleanser", "120ml"],
  ["listed:3de3b72275e9c4d34e2824", "serum", "50ml"],
  ["listed:39482100a4341eb7bcf165", "toner", "300ml"],
  ["listed:a6ed101a736c2d39fdaa14", "toner", "60매"],
  ["listed:b6ad90431ad001a733070c", "cleanser", "155ml"],
  ["listed:7fecef7a275e5e42f3b018", "moisturizer", "40ml"],
  ["listed:af1eda68c45059b17d67c2", "serum", "50ml"],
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

test.each(["listed:f01fae9e902fc45676ed7af8", "lookup:benton:107", "listed:d353be7914b013fbb0a894d8"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
