import listedFormulaSources from '../data/listedFormulaSources.json';
import verifiedRoutineFormulas from '../data/verifiedRoutineFormulas.json';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const FORMULA_CASES = [
  {
    "id": "listed:34c02b8700ed394b0d17c66a",
    "name": "구달 라이스 밀크 보습 크림, 70ml, 15개",
    "category": "moisturizer",
    "volume": "70ml",
    "sourceProductId": "3284",
    "listingUrl": "https://www.coupang.com/vp/products/6453948139",
    "officialUrl": "https://clubclio.co.kr/shop/goodsView/0000003284",
    "identityReference": "https://www.coupang.com/vp/products/6453948139",
    "ingredientCount": 34,
    "orderHash": "8c15c03f"
  },
  {
    "id": "listed:664a5bbeb3648aa85508aa91",
    "name": "[단독 리필기획] 구달 어성초 히알루론 수딩 토너 350ml 리필 기획",
    "category": "toner",
    "volume": "350ml",
    "sourceProductId": "5156",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000201650",
    "officialUrl": "https://clubclio.co.kr/shop/goodsView/5156",
    "identityReference": "https://clubclio.co.kr/shop/goodsView/5156",
    "ingredientCount": 53,
    "orderHash": "dcbecca2"
  },
  {
    "id": "listed:dc8b8ff0f503b0788e269dd7",
    "name": "구달 어성초 징크 히알루론 레드 수딩 세럼",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "7478",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000254852",
    "officialUrl": "https://clubclio.co.kr/shop/goodsView/0000007478",
    "identityReference": "https://clubclio.co.kr/shop/goodsView/0000007478",
    "ingredientCount": 51,
    "orderHash": "fe491ce0"
  },
  {
    "id": "listed:c411faa51d37bcf1e5e2e388",
    "name": "구달 청귤 비타C E TXA 세럼",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "7178",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000252249",
    "officialUrl": "https://clubclio.co.kr/shop/goodsView/0000007178",
    "identityReference": "https://clubclio.co.kr/shop/goodsView/0000007178",
    "ingredientCount": 53,
    "orderHash": "389bf306"
  }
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

describe('Goodal domestic toner, serum and cream formula review', () => {
  test.each(FORMULA_CASES)('$id preserves the listed identity and exact domestic formula order', testCase => {
    const item = getRoutineLookupProduct(testCase.id);
    expect(item).toMatchObject({
      id: testCase.id,
      brand: '구달',
      name: testCase.name,
      category: testCase.category,
      volume: testCase.volume,
      listingOnly: true,
      formulaVerified: false,
    });
    expect(listedFormulaSources[testCase.id]).toMatchObject({
      name: testCase.name,
      brand: '구달',
      category: testCase.category,
      volume: testCase.volume,
      listingUrl: testCase.listingUrl,
      officialUrl: testCase.officialUrl,
      identityReference: testCase.identityReference,
      sourceMarket: 'KR',
      sourceProductId: testCase.sourceProductId,
    });
    const formula = readOfficialFormula(null, item);
    expect(formula).toMatchObject({
      name: testCase.name,
      category: testCase.category,
      volume: testCase.volume,
      sourceUrl: testCase.officialUrl,
      evidenceUrl: testCase.officialUrl,
      hydrationSignal: true,
    });
    expect(formula.ingredients).toHaveLength(testCase.ingredientCount);
    expect(formulaOrderHash(formula.ingredients)).toBe(testCase.orderHash);
    expect(verifiedRoutineFormulas[testCase.id]).toBeDefined();
    expect(products.some(product => product.id === testCase.id)).toBe(false);
  });
});

describe('Graymelin domestic cleansing oil formula review', () => {
  const id = 'listed:bb90ded0ef08ce5e52a6a4e0';
  const officialUrl = 'https://www.graymelin.com/product/%EA%B7%B8%EB%A6%B0%EB%9D%BC%EC%9D%B4%ED%8A%B8-%ED%81%B4%EB%A0%8C%EC%A7%95%EC%98%A4%EC%9D%BC-400ml-%EC%82%B0%EB%9C%BB%EC%A7%84%EC%A0%95/400/category/4/display/1/';

  test('preserves the search identity and exact six-ingredient domestic disclosure', () => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({
      id,
      brand: '그레이멜린',
      name: '그레이멜린 그린라이트 클렌징 오일 400ml',
      category: 'cleanser',
      volume: '400ml',
      listingOnly: true,
      formulaVerified: false,
    });
    expect(listedFormulaSources[id]).toMatchObject({
      name: item.name,
      brand: '그레이멜린',
      category: 'cleanser',
      volume: '400ml',
      listingUrl: 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000144851',
      officialUrl,
      identityReference: officialUrl,
      sourceMarket: 'KR',
      sourceProductId: '400',
      formulaLookupId: 'lookup:graymelin:400',
    });
    const formula = readOfficialFormula(null, item);
    expect(formula).toMatchObject({
      name: item.name,
      category: 'cleanser',
      volume: '400ml',
      sourceUrl: officialUrl,
      evidenceUrl: officialUrl,
      hydrationSignal: false,
    });
    expect(formula.ingredients).toEqual([
      '에틸헥실팔미테이트',
      '솔베스-30테트라올리에이트',
      '녹차씨오일(1000ppm)',
      '드럼스틱씨오일(1000ppm)',
      '파파야씨오일(1000ppm)',
      '향료',
    ]);
    expect(formulaOrderHash(formula.ingredients)).toBe('93838a30');
    expect(verifiedRoutineFormulas[id]).toBeDefined();
    expect(products.some(product => product.id === id)).toBe(false);
  });
});

describe('Graymelin current domestic cleanser formula batch', () => {
  const cases = [
  {
    "id": "listed:c1e54cca762389abef5fe1e7",
    "name": "그레이멜린 센텔라 크레이지 폼 클렌저 500ml",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000130399",
    "officialUrl": "https://www.graymelin.com/product/11-%ED%81%AC%EB%A0%88%EC%9D%B4%EC%A7%80-%EB%8C%80%EC%9A%A9%EB%9F%89-%ED%8F%BC%ED%81%B4%EB%A0%8C%EC%A7%95-500ml/420/",
    "sourceProductId": "420",
    "formulaLookupId": "lookup:graymelin:420",
    "count": 35,
    "hash": "527536e9"
  },
  {
    "id": "listed:894049aca7f92501fffa9e10",
    "name": "그레이멜린 아스타잔틴 크레이지 폼 클렌저 500ml",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000130396",
    "officialUrl": "https://www.graymelin.com/product/11-%ED%81%AC%EB%A0%88%EC%9D%B4%EC%A7%80-%EB%8C%80%EC%9A%A9%EB%9F%89-%ED%8F%BC%ED%81%B4%EB%A0%8C%EC%A7%95-500ml/420/",
    "sourceProductId": "420",
    "formulaLookupId": "lookup:graymelin:420",
    "count": 40,
    "hash": "47311125"
  },
  {
    "id": "listed:cd405caeca03cffbd67fe2ce",
    "name": "그레이멜린 차콜 크레이지폼 클렌저 500ml",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000130393",
    "officialUrl": "https://www.graymelin.com/product/11-%ED%81%AC%EB%A0%88%EC%9D%B4%EC%A7%80-%EB%8C%80%EC%9A%A9%EB%9F%89-%ED%8F%BC%ED%81%B4%EB%A0%8C%EC%A7%95-500ml/420/",
    "sourceProductId": "420",
    "formulaLookupId": "lookup:graymelin:420",
    "count": 38,
    "hash": "6b5dc828"
  },
  {
    "id": "listed:ea5daaa1fd348fceae4779f8",
    "name": "그레이멜린 카놀라크레이지 클렌징오일",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000130389",
    "officialUrl": "https://m.graymelin.com/product/%EC%B9%B4%EB%86%80%EB%9D%BC-%ED%81%AC%EB%A0%88%EC%9D%B4%EC%A7%80-%EB%8C%80%EC%9A%A9%EB%9F%89-%ED%81%B4%EB%A0%8C%EC%A7%95%EC%98%A4%EC%9D%BC-500ml-%EB%B8%94%EB%9E%99%ED%97%A4%EB%93%9C%EC%A0%9C%EA%B1%B0/234/",
    "sourceProductId": "234",
    "formulaLookupId": "lookup:graymelin:234",
    "count": 8,
    "hash": "95e54ce4"
  }
];

  test.each(cases)('$id keeps search identity and the exact current domestic disclosure', testCase => {
    const item = getRoutineLookupProduct(testCase.id);
    expect(item).toMatchObject({
      id: testCase.id,
      brand: '그레이멜린',
      name: testCase.name,
      category: 'cleanser',
      volume: '500ml',
      listingOnly: true,
      formulaVerified: false,
    });
    expect(listedFormulaSources[testCase.id]).toMatchObject({
      name: testCase.name,
      brand: '그레이멜린',
      category: 'cleanser',
      volume: '500ml',
      listingUrl: testCase.listingUrl,
      officialUrl: testCase.officialUrl,
      identityReference: testCase.officialUrl,
      sourceMarket: 'KR',
      sourceProductId: testCase.sourceProductId,
      formulaLookupId: testCase.formulaLookupId,
    });
    const formula = readOfficialFormula(null, item);
    expect(formula).toMatchObject({
      name: testCase.name,
      category: 'cleanser',
      volume: '500ml',
      sourceUrl: testCase.officialUrl,
      evidenceUrl: testCase.officialUrl,
      hydrationSignal: false,
    });
    expect(formula.ingredients).toHaveLength(testCase.count);
    expect(formulaOrderHash(formula.ingredients)).toBe(testCase.hash);
    expect(verifiedRoutineFormulas[testCase.id]).toBeDefined();
    expect(products.some(product => product.id === testCase.id)).toBe(false);
  });
});
