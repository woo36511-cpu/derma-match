import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import { getRankedProductCandidates } from './routineRecommendation';
import officialFormats from '../data/cleanserOfficialFormats.json';

const ids = ["listed:1f337c1e18ef8b195af219f1","listed:b22b5c20f383378c41fed991"];
const expected = {subCategory:'foam', classificationBasis:'official_format_reviewed'};
// Manufacturer product pages: Dermaline 22 (150g), SOME BY MI 97 (100ml).
// Format evidence only; functional disclosures, formula identity and approvals are unchanged.
test.each(ids)('reviewed foam format reaches canonical search without promotion: %s', id => {
  const row = officialFormats[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name:row.name,volume:row.volume,listingUrl:row.sourceUrl});
  const exact = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual(expected);
  expect(row.approvalEffect).toBe('none');
  expect(getRankedProductCandidates('cleanser',20).map(x=>x.id)).not.toContain(id);
});
test.each(ids)('reviewed foam requires identity and never overrides balm scope: %s', id => {
  const row = officialFormats[id];
  const p = {id,name:row.name,volume:row.volume,listingUrl:row.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual(expected);
  for (const change of [{id:'listed:unrelated'},{volume:'1ml'},{name:'다른 제품'},{listingUrl:'https://example.com/product/other'}]) {
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});

// EDIT.B official product 61: marketed gel, not evidence of performance or cleansing stage.
test('reviewed EDIT.B gel is descriptive metadata only',()=>{
  const id='listed:59a7a1adccda59f1647041c5', row=officialFormats[id], p=getRoutineLookupProduct(id);
  expect(p).toMatchObject({name:row.name,volume:row.volume,listingUrl:row.sourceUrl});
  const exact=getSearchableCleanserEntries().filter(x=>x.id===getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({subCategory:'gel',classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
