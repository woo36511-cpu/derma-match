import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'lookup:fraijour:195';
test('Fraijour 195 domestic 200g reviewed bubble format reaches the canonical search index', () => {
  const record = officialFormats[id];
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ name: record.name, volume: record.volume, officialUrl: record.sourceUrl });
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({ subCategory: 'bubble', classificationBasis: 'official_format_reviewed' });
  expect(record.approvalEffect).toBe('none');
});
test('Fraijour format evidence never crosses identities or overrides balm exclusion', () => {
  const record = officialFormats[id];
  const product = { id, name: record.name, volume: record.volume, category: 'cleanser', officialUrl: record.sourceUrl };
  expect(classifyCleanser(product)).toEqual({ subCategory: 'bubble', classificationBasis: 'official_format_reviewed' });
  for (const change of [{ id: 'lookup:fraijour:other' }, { volume: '100g' }, { name: '다른 클렌저' }, { officialUrl: 'https://fraijour.co.kr/product/detail.html?product_no=196' }]) {
    expect(classifyCleanser({ ...product, ...change }).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({ ...product, category: 'cleansing_balm' }).subCategory).toBe('excluded_balm');
});
