import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import { getRankedProductCandidates } from './routineRecommendation';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:924a59f7e6cfe02d09601981';
const row = officialFormats[id];
// Identity: exact official product 41, 100g. Format corroboration: https://cepolab.com/brand/about/soap.html
test('cepoLAB 41 solid soap reaches canonical search without recommendation promotion', () => {
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({name:row.name,volume:row.volume,listingUrl:row.sourceUrl});
  const exact = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual({subCategory:'soap_bar',classificationBasis:'official_format_reviewed'});
  expect(row.approvalEffect).toBe('none');
  expect(getRankedProductCandidates('cleanser', 20).map(x => x.id)).not.toContain(id);
});
test('cepoLAB format requires exact identity and preserves balm exclusion', () => {
  const p = {id,name:row.name,volume:row.volume,listingUrl:row.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'soap_bar',classificationBasis:'official_format_reviewed'});
  for (const change of [{id:'listed:unrelated'},{volume:'50g'},{name:'다른 제품'},{listingUrl:'https://cepolab.com/product/detail.html?product_no=42'}]) {
    expect(classifyCleanser({...p,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
