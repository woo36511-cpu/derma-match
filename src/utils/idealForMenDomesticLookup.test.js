import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:db7081701ab22d6eca8db8c5", "cleanser", "150ml", "A000000208895"],
  ["listed:b4afdc5e19a85fa944e655a7", "moisturizer", "150ml", "A000000228228"],
  ["listed:dcdec319dc587b050b461a81", "moisturizer", "150ml", "A000000225943"],
])("%s is searchable by the domestic listing and remains outside recommendation approval", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    brand: "아이디얼포맨",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toContain(sourceProductId);
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches[0]).toBe(product);
  expect(searchRoutineProducts(product.name, 12, false, [category === "cleanser" ? "toner" : "cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
});

test("the existing Ideal For Men toner keeps its current lookup ID", () => {
  const existing = getRoutineLookupProduct("listed:72645e1d9a55fd9e26f4dea0");
  expect(existing).toMatchObject({
    id: "listed:72645e1d9a55fd9e26f4dea0",
    brand: "아이디얼포맨",
    category: "toner",
  });
  expect(exactRoutineLookupProducts(existing.name, "toner")).toContain(existing);
});
