import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const cases = [['lookup:klavuu:703','50매'],['lookup:klavuu:705','100매']];
test.each(cases)('Klavuu %s reviewed pad classification reaches canonical search', (id, volume) => {
  const row = officialFormats[id];
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({name:row.name,volume,cleanserClassification:{subCategory:'wipe',classificationBasis:'official_format_reviewed'}});
  expect(row.approvalEffect).toBe('none');
});
test.each(cases)('Klavuu %s requires exact identity for descriptive evidence', (id,volume) => {
  const row=officialFormats[id];
  const p={id,name:row.name,volume,category:'cleanser',officialUrl:row.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:'wipe',classificationBasis:'official_format_reviewed'});
  for(const change of [{volume:'10매'},{id:'lookup:klavuu:other'},{name:'다른 클렌저'},{officialUrl:'https://www.klavuu.com/product/detail.html?product_no=999'}])
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
