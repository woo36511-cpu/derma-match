import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const ids = ['listed:b3511eb38293f19b86407ee4', 'listed:016a168022a2b69641b48541'];

test.each(ids)('Yon-Ka exact reviewed water format reaches canonical search: %s', id => {
  const row = officialFormats[id];
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({
    name: row.name,
    volume: row.volume,
    cleanserClassification: { subCategory: 'water', classificationBasis: 'official_format_reviewed' },
  });
  expect(row.approvalEffect).toBe('none');
});

test('Yon-Ka reviewed page and volume cannot be borrowed across sizes', () => {
  const [a, b] = ids.map(id => officialFormats[id]);
  const product = { id: a.id, name: a.name, volume: a.volume, category: 'cleanser', listingUrl: a.sourceUrl };
  expect(classifyCleanser(product)).toEqual({ subCategory: 'water', classificationBasis: 'official_format_reviewed' });
  expect(classifyCleanser({ ...product, listingUrl: b.sourceUrl }).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({ ...product, volume: b.volume }).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({ ...product, id: b.id }).classificationBasis).not.toBe('official_format_reviewed');
});
