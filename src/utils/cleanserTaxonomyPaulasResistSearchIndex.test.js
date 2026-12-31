import { createHash } from 'crypto';
import verifiedFormulas from '../data/verifiedRoutineFormulas.json';
import { classifyCleanser } from './cleanserTaxonomy';
import { getCanonicalRoutineProductId, getRoutineLookupProduct, getSearchableCleanserEntries } from './routineLookup';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRankedProductCandidates } from './routineRecommendation';
import formats from '../data/cleanserOfficialFormats.json';

test.each([
  ['listed:f3b440b89d6a8ab2e9ed402b','milk',23,'b4487841600a433377354bf6fc45d9a91d4159086a673390a654c44c87dd099c'],
  ['listed:ff08f9d403a183b451a201fe','foam',45,'b2fa2bf153b6ca8089b62aa8084f4c2de770b6a000f0f580cb4c27dd77666fc9'],
])('reviewed domestic 190ml Resist cleanser %s keeps descriptive subtype %s independent of verified formula and recommendation approval', (id, subCategory, ingredientCount, ingredientHash) => {
  const row = formats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({id, name:row.name, volume:'190ml', listingUrl:row.sourceUrl, listingOnly:true, formulaVerified:false});
  const matches = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0].cleanserClassification).toEqual({subCategory,classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  // The descriptive-format review itself still grants no formula or approval.
  // An independently verified exact domestic formula is now available for these two IDs.
  const reviewedAt = Date.parse('2026-12-31T13:48:30Z');
  const formula = readOfficialFormula(null, p, reviewedAt);
  expect(formula).toEqual(verifiedFormulas[id]);
  expect(formula).toMatchObject({name:row.name,category:'cleanser',volume:'190ml',sourceUrl:row.sourceUrl});
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(createHash('sha256').update(JSON.stringify(formula.ingredients)).digest('hex')).toBe(ingredientHash);
  expect(readOfficialFormula(null,{...p,volume:'30ml'},reviewedAt)).toBeNull();
  expect(readOfficialFormula(null,{...p,sourceMarket:'US'},reviewedAt)).toBeNull();
  expect(getRankedProductCandidates('cleanser',30).some(x=>x.id===id)).toBe(false);
  const exact = {id,name:row.name,volume:row.volume,listingUrl:row.sourceUrl,category:'cleanser'};
  for (const change of [{id:'listed:other'}, {volume:'30ml'}, {name:'다른 리지스트 클렌저'}, {listingUrl:'https://example.com/other'}]) {
    expect(classifyCleanser({...exact,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...exact,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
