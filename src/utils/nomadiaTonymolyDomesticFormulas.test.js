import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const records = [
  {
    "id": "lookup:nomadia:11",
    "category": "cleanser",
    "volume": "190ml",
    "count": 46,
    "last": " 프로판다이올"
  },
  {
    "id": "listed:c961cc1dbbecdf627795aeef",
    "category": "moisturizer",
    "volume": "60ml",
    "count": 33,
    "last": "클레리오일"
  },
  {
    "id": "listed:d5f4582fb7a454fd9419efb3",
    "category": "toner",
    "volume": "100ml",
    "count": 34,
    "last": "1,2-헥산다이올"
  }
];

test.each(records)("reads the complete Korean formula for $id", ({id, category, volume, count, last}) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[0]).toBe("정제수");
  expect(formula.ingredients.at(-1)).toBe(last);
});

test("continues to use the distinct search ID for the 500 mL planning listing", () => {
  const product = getRoutineLookupProduct("listed:4d90760f736f5a3d1f7669b3");
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
});
