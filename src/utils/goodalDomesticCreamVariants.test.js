import listedFormulaSources from '../data/listedFormulaSources.json';
import verifiedRoutineFormulas from '../data/verifiedRoutineFormulas.json';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const FORMULA_CASES = [
  {
    id: 'listed:91007ce1c961607b18de17d6',
    name: '[비타캡슐/착색이별] 구달 청귤 비타C 잡티케어 크림 알파 75ml 기획',
    sourceProductId: '6585',
    listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000229768',
    officialUrl: 'https://clubclio.co.kr/shop/goodsView/0000006585',
    ingredientCount: 57,
    orderHash: '9e8dfefa',
  },
  {
    id: 'listed:70b05d484274b6a91e8a767e',
    name: '[텔레토비 콜라보] 구달 어성초 히알루론 수딩 크림 75ml 리필 기획 (+75ml)',
    sourceProductId: '5158',
    listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000257128',
    officialUrl: 'https://clubclio.co.kr/shop/goodsView/0000005158',
    ingredientCount: 61,
    orderHash: 'e581df9b',
  },
];

const HELD_IDS = [
  'listed:93137c1f409db66332cfbae0',
  'listed:b68c81e1f3eb568666d16ead',
];

const formulaOrderHash = ingredients => {
  const value = JSON.stringify(ingredients);
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  return hash.toString(16).padStart(8, '0');
};

describe('Goodal domestic cream variant formulas', () => {
  test.each(FORMULA_CASES)('$id preserves exact current domestic identity and formula order', testCase => {
    const item = getRoutineLookupProduct(testCase.id);
    expect(item).toMatchObject({
      id: testCase.id,
      brand: '구달',
      name: testCase.name,
      category: 'moisturizer',
      listingOnly: true,
      formulaVerified: false,
    });

    expect(listedFormulaSources[testCase.id]).toMatchObject({
      name: testCase.name,
      brand: '구달',
      category: 'moisturizer',
      volume: '75ml',
      listingUrl: testCase.listingUrl,
      officialUrl: testCase.officialUrl,
      identityReference: testCase.officialUrl,
      sourceMarket: 'KR',
      sourceProductId: testCase.sourceProductId,
    });

    const formula = readOfficialFormula(null, item);
    expect(formula).toMatchObject({
      name: testCase.name,
      category: 'moisturizer',
      volume: '75ml',
      sourceUrl: testCase.officialUrl,
      evidenceUrl: testCase.officialUrl,
      hydrationSignal: true,
    });
    expect(formula.ingredients).toHaveLength(testCase.ingredientCount);
    expect(formulaOrderHash(formula.ingredients)).toBe(testCase.orderHash);
    expect(products.some(product => product.id === testCase.id)).toBe(false);
  });

  test.each(HELD_IDS)('$id remains unverified when scope or exact variant evidence is unresolved', id => {
    expect(listedFormulaSources[id]).toBeUndefined();
    expect(verifiedRoutineFormulas[id]).toBeUndefined();
  });
});
