import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'lookup:zeroid:325';
const row = officialFormats[id];
test('ZEROID 325 official 240ml dispensed bubble format reaches canonical search', () => {
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name:row.name, volume:row.volume, officialUrl:row.sourceUrl});
  const exact = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({subCategory:'bubble', classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
});
test('ZEROID descriptive evidence requires exact identity and does not override balm exclusion', () => {
  const p = {id,name:row.name,volume:row.volume,officialUrl:row.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'bubble',classificationBasis:'official_format_reviewed'});
  for (const change of [{id:'lookup:zeroid:unrelated'},{volume:'100ml'},{name:'다른 세안제'},{officialUrl:'https://www.zeroid.co.kr/web/product/product_detail.asp?idx=326'}]) {
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
