import { getCanonicalRoutineProductId, getSearchableCleanserEntries, getRoutineLookupProduct } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import { getRankedProductCandidates } from './routineRecommendation';
import officialFormats from '../data/cleanserOfficialFormats.json';

const id = 'listed:b5ab2a5b5deeee21a5850751';
const listingUrl = 'https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=379';
const expected = {subCategory:'bubble', classificationBasis:'official_format_reviewed'};

test('ARZTIN 379 165ml official pump bubble format reaches canonical search without promotion', () => {
  const row = officialFormats[id];
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({name:row.name,volume:row.volume,listingUrl,officialUrl:row.sourceUrl});
  const exact = getSearchableCleanserEntries().filter(p => p.id === getCanonicalRoutineProductId(id));
  expect(exact).toHaveLength(1);
  expect(exact[0].cleanserClassification).toEqual(expected);
  expect(row.approvalEffect).toBe('none');
  expect(getRankedProductCandidates('cleanser',20).map(p=>p.id)).not.toContain(id);
});

test('ARZTIN format requires exact identity and preserves balm exclusion', () => {
  const row = officialFormats[id];
  const product = {id,name:row.name,volume:row.volume,listingUrl,officialUrl:row.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(product)).toEqual(expected);
  for (const change of [{id:'listed:other'},{name:'다른 제품'},{volume:'100ml'},{officialUrl:'https://example.com/other'},{officialUrl:undefined}]) {
    expect(classifyCleanser({...product,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...product,officialUrl:undefined,listingUrl:row.sourceUrl})).toEqual(expected);
  expect(classifyCleanser({...product,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
});
