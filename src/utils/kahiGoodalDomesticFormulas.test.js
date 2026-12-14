import listedFormulaSources from '../data/listedFormulaSources.json';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const FORMULA_CASES = [
  {
    id: 'listed:32e407ede07ca376cd49260e',
    brand: '가히',
    name: '[촉촉광채/올인원멀티케어] 가히 멀티밤 9g',
    category: 'moisturizer',
    volume: '9g',
    sourceProductId: '11',
    listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000250188',
    officialUrl:
      'https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%EB%A9%80%ED%8B%B0%EB%B0%A4-9g/11/',
    evidenceUrl:
      'https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%EB%A9%80%ED%8B%B0%EB%B0%A4-%EB%A6%AC%ED%95%84%ED%82%A4%ED%8A%B8-9g-2%EA%B0%9C/145/',
    ingredientCount: 47,
    orderHash: 'bc73f7cb',
    hydrationSignal: true,
  },
  {
    id: 'listed:50c28774512f2c71d050b7bf',
    brand: '가히',
    name: '가히 아이밤 9g',
    category: 'moisturizer',
    volume: '9g',
    sourceProductId: '81',
    listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000254849',
    officialUrl:
      'https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%EC%95%84%EC%9D%B4%EB%B0%A4-9g/81/',
    evidenceUrl:
      'https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%EC%95%84%EC%9D%B4%EB%B0%A4-9g/81/',
    ingredientCount: 48,
    orderHash: 'c9e0b7d1',
    hydrationSignal: true,
  },
  {
    id: 'listed:bedeb0163b123493e0468052',
    brand: '구달',
    name: '[블랙헤드/눈시림NO] 구달 어성초 히알루론 수딩 모공 클렌징오일',
    category: 'cleanser',
    volume: '200ml',
    sourceProductId: '05421',
    listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000206968',
    officialUrl: 'https://clubclio.co.kr/shop/goodsView/05421',
    evidenceUrl: 'https://clubclio.co.kr/shop/goodsView/05421',
    ingredientCount: 56,
    orderHash: '32790247',
    hydrationSignal: false,
  },
  {
    id: 'listed:c97c4dc1ac4ece929f92c8b1',
    brand: '구달',
    name: '[피지케어/저자극] 구달 어성초 히알루론 수딩 모공 클렌징폼',
    category: 'cleanser',
    volume: '150ml',
    sourceProductId: '5420',
    listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000206969',
    officialUrl: 'https://clubclio.co.kr/shop/goodsView/5420',
    evidenceUrl: 'https://clubclio.co.kr/shop/goodsView/5420',
    ingredientCount: 76,
    orderHash: '5bbb5ce4',
    hydrationSignal: true,
  },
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

describe('KAHI and Goodal domestic listed formulas', () => {
  test.each(FORMULA_CASES)('$id preserves identity and exact domestic formula order', testCase => {
    const item = getRoutineLookupProduct(testCase.id);
    expect(item).toBeTruthy();
    expect(item).toMatchObject({
      id: testCase.id,
      brand: testCase.brand,
      name: testCase.name,
      category: testCase.category,
      listingOnly: true,
      formulaVerified: false,
    });

    const source = listedFormulaSources[testCase.id];
    expect(source).toMatchObject({
      sourceMarket: 'KR',
      sourceProductId: testCase.sourceProductId,
      volume: testCase.volume,
      officialUrl: testCase.officialUrl,
      identityReference: testCase.evidenceUrl,
      listingUrl: testCase.listingUrl,
    });

    const formula = readOfficialFormula(null, item);
    expect(formula).toBeTruthy();
    expect(formula.sourceMarket).toBe('KR');
    expect(formula.sourceUrl).toBe(testCase.officialUrl);
    expect(formula.evidenceUrl).toBe(testCase.evidenceUrl);
    expect(formula.ingredients).toHaveLength(testCase.ingredientCount);
    expect(formulaOrderHash(formula.ingredients)).toBe(testCase.orderHash);
    expect(formula.hydrationSignal).toBe(testCase.hydrationSignal);

    expect(products.some(product => product.id === testCase.id)).toBe(false);
  });
});
