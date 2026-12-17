import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRankedProductCandidates } from './routineRecommendation';

const id = 'listed:dc9be3e10b2f411f0b99f907';
test('YUNJAC exact domestic water format reaches canonical search only', () => {
  const row = officialFormats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name: row.name, volume: row.volume, listingUrl: row.sourceUrl, listingOnly: true, formulaVerified: false});
  const exact = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({subCategory:'water', classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(readOfficialFormula(null,p)).toBeNull();
  expect(getRankedProductCandidates('cleanser',20).map(x=>x.id)).not.toContain(id);
});
test('YUNJAC format does not transfer by name or override balm exclusion', () => {
  const row = officialFormats[id];
  const p = {id,name:row.name,volume:row.volume,category:'cleanser',listingUrl:row.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:'water',classificationBasis:'official_format_reviewed'});
  for(const change of [{id:'listed:unrelated'}, {volume:'100ml'}, {name:'다른 세안제'}, {listingUrl:'https://www.yunjac.com/ko/product/view/100001314'}])
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
