import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:3ef8c8c8fa8e5a9fb62a00ca';
const row = officialFormats[id];

test('Le Mieux 45 reviewed gel-to-foam format reaches canonical search', () => {
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({
    name: row.name, volume: '180ml',
    cleanserClassification: { subCategory: 'gel_to_foam', classificationBasis: 'official_format_reviewed' },
  });
  expect(row.approvalEffect).toBe('none');
});

test('Le Mieux 45 official format is exact to product, volume, name and source', () => {
  const product = { id, name: row.name, volume: row.volume, category: 'cleanser', listingUrl: row.sourceUrl };
  expect(classifyCleanser(product)).toEqual({ subCategory: 'gel_to_foam', classificationBasis: 'official_format_reviewed' });
  for (const change of [{volume:'100ml'}, {id:'listed:different'}, {name:'다른 클렌저'}, {listingUrl:'https://example.com/product/45'}]) {
    expect(classifyCleanser({...product,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...product, category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
