import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:2df5c7a507d64811f976bb4", "toner", "14", "200ml"],
  ["listed:c3e1a5db48d605d22f78a44", "moisturizer", "264", "210ml", true],
  ["listed:c3aba2c9cfa37c3378d2d7a", "serum", "13", "35ml"],
  ["listed:2f5be49bd00d7ac477a2dfd", "moisturizer", "168", "50ml"],
  ["listed:530c9e2ae832512c0d279ec", "serum", "353", null],
  ["listed:90bd389c39ce70c7547b964", "cleanser", "A000000172796", null],
  ["listed:59e0a6a89ff4707b2944f0b", "cleanser", "A000000204371", null],
])("finds the domestic listing %s and keeps search-only eligibility", (id, category, sourceProductId, volume, hasPublishedFormula = false) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(product.volume || null).toBe(volume);
  expect(product.image).toMatch(/^https:\/\/(suiskin\.co\.kr|image\.oliveyoung\.co\.kr)\//);
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(Boolean(readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z")))).toBe(hasPublishedFormula);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
