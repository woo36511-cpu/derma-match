import { classifyCleanser } from './cleanserTaxonomy';
import { getCanonicalRoutineProductId, getRoutineLookupProduct, getSearchableCleanserEntries } from './routineLookup';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRankedProductCandidates } from './routineRecommendation';
import formats from '../data/cleanserOfficialFormats.json';

test.each([
  ['listed:f3b440b89d6a8ab2e9ed402b','milk'],
  ['listed:ff08f9d403a183b451a201fe','foam'],
])('reviewed domestic 190ml Resist cleanser %s has descriptive subtype %s only', (id, subCategory) => {
  const row = formats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({id, name:row.name, volume:'190ml', listingUrl:row.sourceUrl, listingOnly:true, formulaVerified:false});
  const matches = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0].cleanserClassification).toEqual({subCategory,classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(readOfficialFormula(null,p)).toBeNull();
  expect(getRankedProductCandidates('cleanser',30).some(x=>x.id===id)).toBe(false);
  const exact = {id,name:row.name,volume:row.volume,listingUrl:row.sourceUrl,category:'cleanser'};
  for (const change of [{id:'listed:other'}, {volume:'30ml'}, {name:'다른 리지스트 클렌저'}, {listingUrl:'https://example.com/other'}]) {
    expect(classifyCleanser({...exact,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...exact,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
