import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser, groupRankedCleansers } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:09afcc0834036dab6aed0500';
const row = officialFormats[id];
const product = { id, name: row.name, volume: row.volume, listingUrl: row.sourceUrl, category: 'cleanser' };

test('exact Shai milk-to-foam official format reaches canonical search', () => {
  const matches = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({ name: row.name, volume: row.volume, cleanserClassification: { subCategory: 'milk_to_foam', classificationBasis: 'official_format_reviewed' } });
  expect(row.approvalEffect).toBe('none');
  expect(row.performance).toBeUndefined();
});

test('reviewed milk-to-foam does not cross product ID, size or source', () => {
  expect(classifyCleanser(product)).toEqual({ subCategory: 'milk_to_foam', classificationBasis: 'official_format_reviewed' });
  for (const invalid of [{id:'listed:other'}, {volume:'100ml'}, {listingUrl:'https://example.com/307'}]) {
    expect(classifyCleanser({...product,...invalid})).toEqual({subCategory:'unknown',classificationBasis:'unconfirmed'});
  }
  expect(classifyCleanser({...product,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});

test('explicit transition labels remain candidates and grouping preserves ranked products', () => {
  const candidate = {id:'other',category:'cleanser',name:'밀크 투 폼 클렌저'};
  expect(classifyCleanser(candidate)).toEqual({subCategory:'milk_to_foam',classificationBasis:'name_candidate'});
  expect(classifyCleanser({...candidate,name:'밀크 투 폼 오일 투 폼'}).classificationBasis).toBe('conflict');
  expect(groupRankedCleansers([product,candidate])).toEqual({milk_to_foam:[product,candidate]});
});
