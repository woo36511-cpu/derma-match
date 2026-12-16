import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const cases = [
  'listed:d63ecb9acc6a9210909ab72d',
  'listed:4ae65892dc5c723fdd053456',
];

test.each(cases)('reviewed gel format reaches canonical search: %s', id => {
  const row = officialFormats[id];
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({
    name: row.name, volume: row.volume,
    cleanserClassification: { subCategory: 'gel', classificationBasis: 'official_format_reviewed' },
  });
  expect(row.approvalEffect).toBe('none');
});

test.each(cases)('reviewed gel evidence cannot cross ID, size or source: %s', id => {
  const row = officialFormats[id];
  const product = { id, name: row.name, volume: row.volume, category: 'cleanser', listingUrl: row.sourceUrl };
  expect(classifyCleanser(product)).toEqual({ subCategory: 'gel', classificationBasis: 'official_format_reviewed' });
  expect(classifyCleanser({ ...product, volume: '999ml' }).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({ ...product, id: 'listed:different' }).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({ ...product, listingUrl: 'https://example.com/product/66' }).classificationBasis).not.toBe('official_format_reviewed');
});
