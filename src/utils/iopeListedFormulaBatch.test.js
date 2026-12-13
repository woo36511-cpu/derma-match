import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { readOfficialFormula } from "../services/officialCosmetics";

const expected = [
  ["listed:c69f8d66a14df62e62b2188f", "toner", 36, "1,2-헥산다이올"],
  ["listed:ffff767d128ba05b9b8c45c3", "toner", 28, "1,2-헥산다이올"],
  ["listed:c0a87efbace0831b3efe5b35", "moisturizer", 42, "1,2-헥산다이올"],
];

test.each(expected)("the reviewed Korean IOPE 150ml formula remains under %s", (id, category, count, marker) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, volume: "150ml", category, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category).map(row => row.id)).toContain(id);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-13T07:00:00Z"));
  expect(formula).toMatchObject({ sourceUrl: product.listingUrl, volume: "150ml", hydrationSignal: true });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(marker);
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, Date.parse("2026-12-13T07:00:00Z"))).toBeNull();
});
