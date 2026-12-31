import { classifyCleanser } from './cleanserTaxonomy';
import { getCanonicalRoutineProductId, getRoutineLookupProduct, getSearchableCleanserEntries } from './routineLookup';
import formats from '../data/cleanserOfficialFormats.json';

const id = 'listed:19d7b071641ec8f31f070ef9';
const row = formats[id];
const reviewed = { id, category:'cleanser', name:row.name, volume:row.volume, listingUrl:row.sourceUrl };

test('exact reviewed Arencia oil pad is a wipe, not a liquid oil', () => {
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({ name:row.name, volume:row.volume, listingUrl:row.sourceUrl });
  const matches = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0].cleanserClassification).toEqual({subCategory:'wipe',classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(classifyCleanser(reviewed)).toEqual({subCategory:'wipe',classificationBasis:'official_format_reviewed'});
});

test('reviewed pad does not override identity mismatch, legacy conflicts or balm exclusion', () => {
  for (const change of [{id:'listed:other'}, {volume:'90매'}, {name:'다른 클렌징 오일 패드'}, {listingUrl:'https://arencia.co.kr/product/detail.html?product_no=148'}]) {
    expect(classifyCleanser({...reviewed,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...reviewed,category:'cleansing_oil'})).toEqual({subCategory:'unknown',classificationBasis:'conflict'});
  expect(classifyCleanser({...reviewed,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  expect(classifyCleanser({category:'cleanser',name:'일반 클렌징 오일'})).toEqual({subCategory:'oil',classificationBasis:'name_candidate'});
});
