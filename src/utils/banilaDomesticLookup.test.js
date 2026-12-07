import { products } from "../data/products";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  [
    "listed:8ba269da160e035c8b091079",
    "toner",
    "70매"
  ],
  [
    "listed:ccf042dab47cc72cc3ae0c20",
    "toner",
    "70매"
  ],
  [
    "listed:ddd4a853b968836ec305f344",
    "cleanser",
    "180g"
  ],
  [
    "listed:0d6e653712c472052bb24c3c",
    "cleanser",
    "200ml"
  ],
  [
    "listed:ad5b5abbf129b9cfd3da5a4f",
    "cleanser",
    "1g×25포"
  ]
])("finds Banila Co listing %s under its exact category and preserves it in a routine", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const expectedFormula = id === "listed:0d6e653712c472052bb24c3c" ? publishedFormulas["lookup:banila:1321"] : null;
  expect(readOfficialFormula(null, product)).toBe(expectedFormula);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["lookup:banila:683", "listed:744d856d4cae3a264c8b9b60", "listed:04c6af9db86c4262af69aab8"])(
  "retains the saved routine lookup for existing Banila Co ID %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  },
);
