import { classifyCleanser } from './cleanserTaxonomy';
import { getCanonicalRoutineProductId, getRoutineLookupProduct, getSearchableCleanserEntries } from './routineLookup';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRankedProductCandidates } from './routineRecommendation';
import formats from '../data/cleanserOfficialFormats.json';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';

test('reviewed domestic CALM 198ml gel-to-lotion cleanser is descriptive only', () => {
  const id = 'listed:7ba65e5973275463bb77dc0a';
  const row = formats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({id, name:row.name, volume:'198ml', listingUrl:row.sourceUrl, listingOnly:true, formulaVerified:false});
  const matches = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0].cleanserClassification).toEqual({subCategory:'gel',classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  // Formula publication is independent of descriptive format review.
  const published = publishedFormulas[id];
  expect(published).toMatchObject({name: row.name, category: 'cleanser', volume: row.volume, sourceUrl: row.sourceUrl});
  expect(published.ingredients.length).toBeGreaterThan(0);
  const reviewedAt = Date.parse(published.checkedAt);
  expect(Number.isFinite(reviewedAt)).toBe(true);
  expect(readOfficialFormula(null, p, reviewedAt)).toEqual(published);
  expect(readOfficialFormula(null, {...p, officialUrl:'https://example.com/other'}, reviewedAt)).toBeNull();
  expect(readOfficialFormula(null, {...p, volume:'30ml'}, reviewedAt)).toBeNull();
  expect(readOfficialFormula(null, p, reviewedAt + 91 * 86400000)).toBeNull();
  for (const level of [...Array.from({length:10}, (_, i)=>i+1),30]) {
    expect(getRankedProductCandidates('cleanser',level).some(x=>x.id===id)).toBe(false);
  }
  const exact = {id,name:row.name,volume:row.volume,listingUrl:row.sourceUrl,category:'cleanser'};
  for (const change of [{id:'listed:other'}, {volume:'30ml'}, {name:'다른 캄 클렌저'}, {listingUrl:'https://example.com/other'}]) {
    expect(classifyCleanser({...exact,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...exact,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
