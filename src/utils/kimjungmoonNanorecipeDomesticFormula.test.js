import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';
import { getRankedProductCandidates } from './routineRecommendation';

const reviewedCases = [
  {
    id: 'lookup:curealoe:599',
    name: '김정문알로에 하이드라 수딩 토너',
    category: 'toner',
    volume: '130ml',
    sourceUrl: 'https://www.cureofficial.com/product/130ml-%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%EC%88%98%EB%94%A9-%ED%86%A0%EB%84%88/599/',
    evidenceUrl: 'https://m.gsshop.com/prd/prd.gs?prdid=1104768159',
    ingredientCount: 34,
    ingredientHash: 2389909194,
  },
  {
    id: 'listed:916e8fa329e24260b4132de0',
    name: '나노레시피 디-판테놀 75% 앰플 33g',
    category: 'serum',
    volume: '33g',
    sourceUrl: 'https://www.nanorecipe.com/products/8473504031',
    evidenceUrl: 'https://item.gmarket.co.kr/Item/ItemDetailV2?detailVersionType=2&goodsCode=4801009838',
    ingredientCount: 3,
    ingredientHash: 3421373084,
  },
];

test.each(reviewedCases)('publishes the reviewed domestic formula under $id without granting recommendation eligibility', ({
  id,
  name,
  category,
  volume,
  sourceUrl,
  evidenceUrl,
  ingredientCount,
  ingredientHash,
}) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, category, volume });
  expect(searchRoutineProducts(name).matches.map(product => product.id)).toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({ name, category, volume, sourceUrl, evidenceUrl });
  expect(formula.ingredients).toHaveLength(ingredientCount);

  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(ingredientHash);

  const recommendationType = category === 'moisturizer' ? 'cream' : category;
  expect(getRankedProductCandidates(recommendationType, 10).map(candidate => candidate.id)).not.toContain(id);
});

test('keeps the two-pack 김정문알로에 offer searchable without treating the bundle title as formula identity', () => {
  const id = 'listed:38ce58bcf09f5f7388ff48d6';
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    name: '김정문알로에 큐어 하이드라 수딩 토너, 130ml, 2개',
    category: 'toner',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(searchRoutineProducts(item.name).matches.map(product => product.id)).toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(getRankedProductCandidates('toner', 10).map(candidate => candidate.id)).not.toContain(id);
});
