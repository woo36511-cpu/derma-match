import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const ids = ["lookup:ariul:189","lookup:ariul:220","lookup:ariul:312","lookup:ariul:544"];
const expected = {subCategory:'wipe',classificationBasis:'official_format_reviewed'};
test.each(ids)('Ariul exact domestic wipe SKU is reviewed in canonical search: %s', id => {
  const row = officialFormats[id], p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name:row.name,volume:row.volume,officialUrl:row.sourceUrl});
  const exact = getSearchableCleanserEntries().filter(x=>x.id===getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual(expected);
  expect(row.approvalEffect).toBe('none');
});
test.each(ids)('Ariul wipe evidence cannot cross SKU identity or override balm exclusion: %s', id => {
  const row=officialFormats[id], p={id,name:row.name,volume:row.volume,officialUrl:row.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual(expected);
  for(const change of [{id:'lookup:ariul:unrelated'},{volume:'999매'},{name:'다른 클렌저'},{officialUrl:'https://ariul.co.kr/product/detail.html?product_no=999999'}]){
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
