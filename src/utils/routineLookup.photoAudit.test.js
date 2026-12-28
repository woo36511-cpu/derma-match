import { getSearchableRoutinePhotoAuditEntries, routineLookupCount, searchRoutineProducts, getRoutineLookupProduct } from "./routineLookup";
import { products } from "../data/products";
import evidence from "../../scripts/product-photo-audit/pilot-evidence.json";

test("photo audit snapshot matches the real search index", () => {
  const rows = getSearchableRoutinePhotoAuditEntries();
  expect(rows).toHaveLength(routineLookupCount);
  expect(new Set(rows.map(p => String(p.id))).size).toBe(rows.length);
  for (const row of rows) {
    if (row.photoLookupId) {
      expect(row.photoLookupId).toMatch(/^lookup:/);
      expect(getRoutineLookupProduct(row.photoLookupId)?.id).toBe(row.id);
      expect(row.id).toMatch(/^listed:/);
    }
    expect(getRoutineLookupProduct(row.id)).toMatchObject({id: row.id, name: row.name, category: row.category});
  }
  if (process.env.PHOTO_AUDIT_EXPORT) {
    require("fs").writeFileSync(process.env.PHOTO_AUDIT_EXPORT, JSON.stringify(rows));
  }
});

test.each(evidence.records)("pilot product $id preserves search and recommendation status", row => {
  const p = getRoutineLookupProduct(row.id);
  expect(p).toMatchObject({id:row.id, name:row.name, volume:row.volume, listingOnly:true, formulaVerified:false});
  expect(searchRoutineProducts(row.name+" "+row.volume, 100, false, [p.category]).matches.some(x=>x.id===row.id)).toBe(true);
  expect(products.some(x=>x.id===row.id)).toBe(false);
  // Photo publication must not change search identity or recommendation eligibility.
});
