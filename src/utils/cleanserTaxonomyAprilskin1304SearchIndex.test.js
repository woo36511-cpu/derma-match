import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';
const id = 'listed:712b049a69cbe88b498e8345';
test('APRILSKIN 1304 exact domestic pack-to-foam format in canonical search', () => {
  const row = officialFormats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name:row.name,volume:row.volume,listingUrl:row.sourceUrl});
  const exact = getSearchableCleanserEntries().filter(x=>x.id===getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({subCategory:'pack_to_foam',classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(Object.keys(row).sort()).toEqual(['id','name','volume','sourceUrl','subCategory','quote','checkedAt','sourceType','approvalEffect'].sort());
});
test('APRILSKIN format cannot cross identity boundaries or override balm exclusion', () => {
  const row = officialFormats[id];
  const p = {id,name:row.name,volume:row.volume,category:'cleanser',listingUrl:row.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:'pack_to_foam',classificationBasis:'official_format_reviewed'});
  for(const change of [{id:'listed:unrelated'},{volume:'60g'},{name:'다른 제품'},{listingUrl:'https://aprilskin.com/product/detail.html?product_no=1305'}])
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
