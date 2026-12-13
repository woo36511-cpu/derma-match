import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const checkedAt = Date.parse('2026-12-13T10:43:00Z');
const cases = [
  {
    "id": "listed:493176fa2169e8d62a9743ca",
    "name": "아포테 튤립알엑스 피디알엔 파우더 클렌저",
    "category": "cleanser",
    "volume": "70g",
    "sourceProductId": "66",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=66",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=66",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260226/TulipRx_Cleanser_16-PRD.jpg",
    "count": 23,
    "first": [
      "옥수수전분",
      "소듐코코일이세티오네이트",
      "글루코오스",
      "소듐라우로일글루타메이트"
    ],
    "last": [
      "소듐디엔에이",
      "흑미추출물",
      "아사이팜열매추출물",
      "흑삼추출물"
    ]
  },
  {
    "id": "listed:aa3946266096244df3e1460b",
    "name": "아포테 튤립알엑스 피디알엔 레티날 나이트 셀 앰플",
    "category": "serum",
    "volume": "14ml",
    "sourceProductId": "68",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=68",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=68",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260508/TulipRx_Night_Ampoule_23-PRD.jpg",
    "count": 55,
    "first": [
      "정제수",
      "글리세린",
      "다이프로필렌글라이콜",
      "판테놀"
    ],
    "last": [
      "흑삼추출물",
      "소듐클로라이드",
      "베타-시토스테롤",
      "피토스테롤"
    ]
  },
  {
    "id": "listed:d5c9f38df60393e5e18fd70a",
    "name": "아포테 튤립알엑스 판테놀 브이크림",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "64",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=64",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=64",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260213/copy-1770950338-TulipRx_V_Cream_23-PRD.jpg",
    "count": 43,
    "first": [
      "정제수",
      "글리세린",
      "부틸렌글라이콜",
      "카프릴릭/카프릭트라이글리세라이드"
    ],
    "last": [
      "토코페롤",
      "흑미추출물",
      "아사이팜열매추출물",
      "흑삼추출물"
    ]
  }
];

test.each(cases)('connects $name official Korean declaration to its existing search ID', (entry) => {
  const product = getRoutineLookupProduct(entry.id);
  expect(product).toMatchObject({
    id: entry.id,
    name: entry.name,
    category: entry.category,
    volume: entry.volume,
    sourceProductId: entry.sourceProductId,
    listingUrl: entry.listingUrl,
    listingOnly: true,
  });
  expect(searchRoutineProducts(product.name, 12, false, [entry.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, checkedAt);
  expect(formula).toMatchObject({
    sourceUrl: entry.sourceUrl,
    evidenceUrl: entry.evidenceUrl,
    volume: entry.volume,
  });
  expect(formula.ingredients).toHaveLength(entry.count);
  expect(formula.ingredients.slice(0, 4)).toEqual(entry.first);
  expect(formula.ingredients.slice(-4)).toEqual(entry.last);
  expect(readOfficialFormula(null, { ...product, volume: '999ml' }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === entry.id)).toBe(false);
});
