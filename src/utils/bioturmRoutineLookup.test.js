import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:d32e6c6c75899def33124d8c", "비오투름 페이스크림 75ml", "75ml", "793"],
  ["listed:26a417f7e89af509fb469061", "비오투름 집중보호크림 50ml", "50ml", "797"],
])("each imported Bioturm cream stays search-only under %s", (id, query, volume, sku) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, category: "moisturizer", volume, listingOnly: true, formulaVerified: false });
  expect(item.listingUrl).toContain(`/${sku}/category/119/`);
  expect(searchRoutineProducts(query, 12, false, ["moisturizer"]).matches[0]?.id).toBe(id);
  expect(searchRoutineProducts(query, 12, false, ["cleanser"]).matches).toEqual([]);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))?.id).toBe(id);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test("both Korean spellings find Advanced without replacing the original IDs", () => {
  const advanced = "listed:8aca351193c771355c6a4d89";
  for (const brand of ["비오텀", "비오투름"]) {
    expect(searchRoutineProducts(`${brand} 클렌징밀크 어드밴스드 200ml`, 12, false, ["cleanser"]).matches[0]?.id).toBe(advanced);
  }
  expect(getRoutineLookupProduct("lookup:bioturm:291")?.id).toBe("lookup:bioturm:291");
  expect(getRoutineLookupProduct("listed:730593cdf83b6e67b18ad4a1")?.id).toBe("listed:730593cdf83b6e67b18ad4a1");
});
