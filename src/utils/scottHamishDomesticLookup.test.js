import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("keeps the Korean Scott Hamish face lotion searchable and separate from recommendation", () => {
  const id = "listed:1cf19607de82019b086b11d1";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id, category: "moisturizer", volume: "180ml", sourceProductId: "22",
    listingOnly: true, formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toEqual([product]);
  expect(searchRoutineProducts("스콧해미쉬 블루 블렌디드 로션", 12, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts("스콧해미쉬 블루 블렌디드 로션", 12, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeFalsy();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
