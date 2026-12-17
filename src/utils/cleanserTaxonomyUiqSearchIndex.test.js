import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:ea5b72e20b2fa8c11f4057d2';
const row = officialFormats[id];
test('UIQ exact official foam evidence reaches canonical search without approval effect', () => {
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({name: row.name, volume: '120ml',
    cleanserClassification: {subCategory: 'foam', classificationBasis: 'official_format_reviewed'}});
  expect(row.approvalEffect).toBe('none');
});
test('UIQ reviewed format is not transferred across identity, size or source and never overrides balm exclusion', () => {
  const p = {id, name: row.name, volume: row.volume, category: 'cleanser', listingUrl: row.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:'foam', classificationBasis:'official_format_reviewed'});
  for (const change of [{id:'listed:b79ace16692a2606bd5cab66'}, {volume:'200ml'}, {name:'유이크 바이옴 레미디 올인원 앰플 클렌저 200ml'}, {listingUrl:'https://www.theuiq.com/product/detail.html?product_no=872'}])
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
