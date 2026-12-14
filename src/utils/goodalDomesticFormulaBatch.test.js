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
