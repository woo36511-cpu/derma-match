import { products } from "../data/products";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { exactRoutineLookupProducts, getRoutineLookupProduct, getSearchableRoutinePhotoAuditEntries, searchRoutineProducts } from "./routineLookup";

test("excludes the published mixed promotion from new search while preserving the saved identity", () => {
  const id = "lookup:drmelaxin:2685";
  const row = expansion.products.find(p => p.id === id);
  expect(row).toBeTruthy();
  expect([...base.products, ...retail].some(p => p.id === id)).toBe(false);
  const item = getRoutineLookupProduct(id);
  expect(item.id).toBe(id);
  expect(getAdultFacialScopeIssue(item)).toBe("여러 제품이 포함된 기획 구성");
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item)).id).toBe(id);
  expect(exactRoutineLookupProducts(row.name, row.category)).not.toContain(item);
  expect(searchRoutineProducts(row.brand, 1000).matches.some(p => p.id === id)).toBe(false);
  expect(getSearchableRoutinePhotoAuditEntries().some(p => p.id === id)).toBe(false);
  expect(products.some(p => p.id === id || p.legacyLookupIds?.includes(id))).toBe(false);
});

test.each(["lookup:roundlab:36", "lookup:roundlab:278"])("keeps the independently published SKU %s searchable and resolvable", id => {
  const row = expansion.products.find(p => p.id === id);
  expect(row).toBeTruthy();
  const item = getRoutineLookupProduct(id);
  expect(item).toBeTruthy();
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item)).id).toBe(item.id);
  expect(exactRoutineLookupProducts(row.name, row.category)).toContain(item);
});
