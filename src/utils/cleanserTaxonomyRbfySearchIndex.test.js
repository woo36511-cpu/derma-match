import { getCanonicalRoutineProductId, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import officialFormats from '../data/cleanserOfficialFormats.json';

const cases = [["listed:72365b64fcceb1f6592b935d","150ml"],["listed:cb37679dabb77cb777b904f2","340ml"]];
test.each(cases)('Rbfy %s official cream classification reaches canonical search', (id, volume) => {
  const row = officialFormats[id];
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({name:row.name, volume,
    cleanserClassification:{subCategory:'cream', classificationBasis:'official_format_reviewed'}});
  expect(row.approvalEffect).toBe('none');
});
test.each(cases)('Rbfy %s requires exact identity and does not transfer sizes', (id, volume) => {
  const row=officialFormats[id];
  const p={id,name:row.name,volume,category:'cleanser',listingUrl:row.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:'cream',classificationBasis:'official_format_reviewed'});
  const other=officialFormats[cases.find(c=>c[0]!==id)[0]];
  for(const change of [{volume:other.volume},{id:other.id},{name:other.name},{listingUrl:other.sourceUrl}])
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
