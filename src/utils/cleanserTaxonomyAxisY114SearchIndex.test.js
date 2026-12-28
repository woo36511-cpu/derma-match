import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:7afb034ea83bcfc631890aba';
test('AXIS-Y 114 domestic 250ml exact listed water format reaches the actual search index', () => {
  const record = officialFormats[id];
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ name: record.name, volume: record.volume, listingUrl: record.sourceUrl });
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({ subCategory: 'water', classificationBasis: 'official_format_reviewed' });
  expect(record.approvalEffect).toBe('none');
});
test('AXIS-Y 114 listed format requires exact identity and official listing URL', () => {
  const record = officialFormats[id];
  const product = { id, name: record.name, volume: record.volume, category: 'cleanser', listingUrl: record.sourceUrl };
  expect(classifyCleanser(product)).toEqual({ subCategory: 'water', classificationBasis: 'official_format_reviewed' });
  for (const change of [{ id: 'listed:unrelated' }, { volume: '200ml' }, { name: '다른 클렌저' }, { listingUrl: 'https://www.axis-y.co.kr/product/other/115/' }]) {
    expect(classifyCleanser({ ...product, ...change }).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({ ...product, category: 'cleansing_balm' }).subCategory).toBe('excluded_balm');
});
