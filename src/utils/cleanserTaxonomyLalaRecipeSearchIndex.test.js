import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:99419c25cd9b50dc001fe109';
const row = officialFormats[id];

test('Lala Recipe reviewed self-foaming pack format reaches canonical search', () => {
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({
    name: row.name,
    volume: row.volume,
    cleanserClassification: { subCategory: 'pack_to_foam', classificationBasis: 'official_format_reviewed' },
  });
  expect(row.approvalEffect).toBe('none');
});

test('Lala Recipe format evidence cannot cross ID, size or source page', () => {
  const product = { id, name: row.name, volume: row.volume, category: 'cleanser', listingUrl: row.sourceUrl };
  expect(classifyCleanser(product)).toEqual({ subCategory: 'pack_to_foam', classificationBasis: 'official_format_reviewed' });
  expect(classifyCleanser({ ...product, volume: '100ml' }).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({ ...product, id: 'listed:different' }).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({ ...product, listingUrl: 'https://example.com/product/185' }).classificationBasis).not.toBe('official_format_reviewed');
});
