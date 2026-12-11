import { products } from "../data/products";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const tonerPads = [
  ["listed:55306e79352c4f43ba868bd2", "스트라이덱스 어성초 카밍 패드", "70매", "192"],
  ["listed:1b2a9cd6f2ce84db6551b46a", "스트라이덱스 센시티브 패드", "55매", "190"],
  ["listed:372302de86d49cc0807205f7", "스트라이덱스 센시티브 패드", "90매", "193"],
  ["listed:8e0fa47de98dec14ac6705d6", "스트라이덱스 맥스플러스 패드", "55매", "A000000205870"],
];

test.each(tonerPads)("keeps domestic Stridex toner pad %s under its stable listed ID", (id, name, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    brand: "스트라이덱스",
    category: "toner",
    volume,
    sourceProductId,
    listingOnly: true,
  });
  expect(product.image).toMatch(/^https:\/\/image\.oliveyoung\.co\.kr\//);
  expect(exactRoutineLookupProducts(name, "toner")).toContain(product);
  expect(searchRoutineProducts(`${name} ${volume}`, 12, false, ["toner"]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("publishes only the exact reviewed Stridex domestic formula", () => {
  const id = "listed:55306e79352c4f43ba868bd2";
  const product = getRoutineLookupProduct(id);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(publishedFormulas[id]);
  expect(formula).toMatchObject({
    name: product.name,
    category: product.category,
    volume: product.volume,
    sourceUrl: product.listingUrl,
  });
  expect(formula.ingredients).toHaveLength(17);
  expect(formula.ingredients[0]).toBe("정제수");
  expect(formula.ingredients.at(-1)).toBe("향료");
});

test.each([
  "listed:1b2a9cd6f2ce84db6551b46a",
  "listed:372302de86d49cc0807205f7",
  "listed:8e0fa47de98dec14ac6705d6",
])("keeps unreviewed Stridex formula %s unpublished", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test("preserves existing Stridex cleanser IDs and avoids promotional-set duplicates", () => {
  expect(getRoutineLookupProduct("listed:ede34f8e1216d4cfc0c6aaeb")).toMatchObject({
    brand: "스트라이덱스",
    category: "cleanser",
  });
  expect(searchRoutineProducts("스트라이덱스", 20, false).matches).toHaveLength(8);
  expect(searchRoutineProducts("스트라이덱스 센시티브 패드", 20, false, ["toner"]).matches).toHaveLength(2);
});
