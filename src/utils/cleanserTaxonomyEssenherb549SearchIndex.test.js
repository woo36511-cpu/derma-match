import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:3e23c960c7b66aefd7564a8b';
const row = officialFormats[id];
test('ESSENHERB 549 exact domestic pack-to-foam format reaches canonical search', () => {
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({ name: row.name, volume: row.volume, listingUrl: row.sourceUrl });
  const matches = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0].cleanserClassification).toEqual({ subCategory: 'pack_to_foam', classificationBasis: 'official_format_reviewed' });
  expect(row.approvalEffect).toBe('none');
  expect(Object.keys(row).sort()).toEqual(['id','name','volume','sourceUrl','subCategory','quote','checkedAt','sourceType','approvalEffect'].sort());
});
test('ESSENHERB descriptive format cannot cross identity boundaries or override excluded balm', () => {
  const p = { id, name: row.name, volume: row.volume, listingUrl: row.sourceUrl, category: 'cleanser' };
  expect(classifyCleanser(p)).toEqual({ subCategory:'pack_to_foam', classificationBasis:'official_format_reviewed' });
  for (const invalid of [{id:'listed:unrelated'}, {volume:'50ml'}, {name:'다른 제품'}, {listingUrl:'https://www.amicosmetic.co.kr/product/detail.html?product_no=550'}]) {
    expect(classifyCleanser({...p,...invalid}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
