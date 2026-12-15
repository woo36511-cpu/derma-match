import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';
import { getRankedProductCandidates } from './routineRecommendation';

const cases = [
  {
    id: 'listed:38ce58bcf09f5f7388ff48d6',
    name: '김정문알로에 큐어 하이드라 수딩 토너, 130ml, 2개',
    category: 'toner',
    volume: '130ml',
    sourceUrl: 'https://m.gsshop.com/prd/prd.gs?prdid=1104768159',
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

test.each(cases)('publishes the reviewed domestic formula under $id without granting recommendation eligibility', ({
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
  expect(item).toMatchObject({ id, name, category, volume, listingOnly: true, formulaVerified: false });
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

  expect(products.some(product => product.id === id)).toBe(false);
  const recommendationType = category === 'moisturizer' ? 'cream' : category;
  expect(getRankedProductCandidates(recommendationType, 10).map(candidate => candidate.id)).not.toContain(id);
});
