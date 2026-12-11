import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:55306e79352c4f43ba868bd2", "스트라이덱스 어성초 카밍 패드", "70매", "192"],
  ["listed:1b2a9cd6f2ce84db6551b46a", "스트라이덱스 센시티브 패드", "55매", "190"],
  ["listed:372302de86d49cc0807205f7", "스트라이덱스 센시티브 패드", "90매", "193"],
  ["listed:8e0fa47de98dec14ac6705d6", "스트라이덱스 맥스플러스 패드", "55매", "A000000205870"],
])("registers domestic Stridex toner pad %s without recommendation approval", (id, name, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    brand: "스트라이덱스",
    category: "toner",
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toMatch(/^https:\/\/image\.oliveyoung\.co\.kr\//);
  expect(exactRoutineLookupProducts(name, "toner")).toContain(product);
  expect(searchRoutineProducts(`${name} ${volume}`, 12, false, ["toner"]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("preserves existing Stridex cleanser IDs and avoids promotional-set duplicates", () => {
  expect(getRoutineLookupProduct("listed:ede34f8e1216d4cfc0c6aaeb")).toMatchObject({
    brand: "스트라이덱스",
    category: "cleanser",
  });
  expect(searchRoutineProducts("스트라이덱스", 20, false).matches).toHaveLength(8);
  expect(searchRoutineProducts("스트라이덱스 센시티브 패드", 20, false, ["toner"]).matches).toHaveLength(2);
});
