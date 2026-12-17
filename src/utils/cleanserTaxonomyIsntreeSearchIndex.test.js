import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRankedProductCandidates } from './routineRecommendation';

const ids = ["listed:1297f93d41367be6341b026c","listed:4d22c5f6f6b8813f42067e2c"];
test.each(ids)('ISNTREE exact reviewed marketed format reaches search without approval changes: %s', id => {
  const row = officialFormats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name: row.name, volume: row.volume, listingUrl: row.sourceUrl, listingOnly: true, formulaVerified: false});
  const exact = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({subCategory:row.subCategory, classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(readOfficialFormula(null,p)).toBeNull();
  expect(getRankedProductCandidates('cleanser',20).map(x=>x.id)).not.toContain(id);
});
test.each(ids)('ISNTREE format never transfers by name alone or overrides exclusion: %s', id => {
  const row = officialFormats[id];
  const p = {id,name:row.name,volume:row.volume,category:'cleanser',listingUrl:row.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:row.subCategory,classificationBasis:'official_format_reviewed'});
  for(const change of [{id:'listed:unrelated'}, {volume:'15g'}, {name:'다른 세안제'}, {listingUrl:'https://isntree.com/product/other/607/'}])
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
