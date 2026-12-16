import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const cases = [["listed:c7272538666c93d464cdde5f","195ml"],["listed:57a84cab35f915f4f3d7bcee","400ml"]];

test.each(cases)('La Rosee %s official gel classification reaches canonical search', (id, volume) => {
  const row = officialFormats[id];
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({name: row.name, volume,
    cleanserClassification: {subCategory:'gel', classificationBasis:'official_format_reviewed'}});
  expect(row.approvalEffect).toBe('none');
});

test.each(cases)('La Rosee %s official format requires exact identity and excludes balms', (id, volume) => {
  const row = officialFormats[id];
  const product = {id, name: row.name, volume, category:'cleanser', listingUrl:row.sourceUrl};
  expect(classifyCleanser(product)).toEqual({subCategory:'gel',classificationBasis:'official_format_reviewed'});
  for (const change of [{volume:'50ml'}, {id:'listed:other'}, {name:'다른 클렌저'}, {listingUrl:'https://larosee.co.kr/shop_view/?idx=999'}]) {
    expect(classifyCleanser({...product,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...product,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
