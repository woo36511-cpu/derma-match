import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    "id": "listed:c2321f3b5f653bf195ece323",
    "name": "에르쯔틴 프레스티지 이엑스 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "103",
    "volume": "50ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=103"
  },
  {
    "id": "listed:3d6f9379e434f159511c3ba4",
    "name": "에르쯔틴 실트 코어 리프팅 세럼",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "377",
    "volume": "30ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=377"
  },
  {
    "id": "listed:e03fca2a2d826906c0cb13c6",
    "name": "에르쯔틴 에이치에이 세라 모이스처 시카 앰플",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "334",
    "volume": "190ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=334"
  },
  {
    "id": "listed:85f22d6cadb8465072595e5e",
    "name": "에르쯔틴 에이치에이 세라 모이스처 카밍 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "335",
    "volume": "80ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=335"
  },
  {
    "id": "listed:bdde0ca8b62a478d2fb6b035",
    "name": "에르쯔틴 에이치에이 세라 모이스처 카밍 토너",
    "category": "toner",
    "otherCategory": "cleanser",
    "sourceProductId": "333",
    "volume": "300ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=333"
  },
  {
    "id": "listed:b5ab2a5b5deeee21a5850751",
    "name": "에르쯔틴 퓨어 버블 클렌저",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "379",
    "volume": "165ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=379"
  },
  {
    "id": "listed:cf5183bf58a2c12f06c4cf49",
    "name": "에르쯔틴 리쥬브네이션 플레게 젤",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "40",
    "volume": "130ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=40"
  },
  {
    "id": "listed:8f1aa8fd9afb359e110af0f4",
    "name": "에르쯔틴 퓨어 필링 투 폼",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "386",
    "volume": "120g",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=386"
  },
  {
    "id": "listed:c67a4994bb372fcc4c343056",
    "name": "에르쯔틴 프레스티지 이엑스 앰플",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "202",
    "volume": "8ml x 4EA",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=202"
  },
  {
    "id": "listed:837eaf85df68dc93c9c8d839",
    "name": "에르쯔틴 프레스티지 이엑스 토너",
    "category": "toner",
    "otherCategory": "cleanser",
    "sourceProductId": "201",
    "volume": "130ml",
    "listingUrl": "https://www.arztinshop.com/product/detail.html?cate_no=158&display_group=1&product_no=201"
  }
];

test.each(cases)('preserves Arztin domestic search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    category,
    sourceProductId,
    volume,
    listingUrl,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toMatch(/^https:\/\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

const reviewedCleanserId = 'listed:b5ab2a5b5deeee21a5850751';

test.each(cases.filter(({ id }) => id !== reviewedCleanserId))('keeps the unreviewed Arztin formula pending for $id', ({ id }) => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test('connects the domestic 165ml pure bubble cleanser disclosure in the declared order', () => {
  const product = getRoutineLookupProduct(reviewedCleanserId);
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({
    name: product.name,
    volume: '165ml',
    category: 'cleanser',
    sourceUrl: 'https://www.arztinshop.com/product/detail.html?cate_no=83&display_group=1&product_no=379',
    ingredients: [
      "정제수",
      "글리세린",
      "다이소듐코코암포다이아세테이트",
      "폴리글리세릴-4카프레이트",
      "코카미도프로필하이드록시설테인",
      "소듐클로라이드",
      "폴리글리세릴-10라우레이트",
      "폴리글리세릴-10미리스테이트",
      "포타슘코코일글리시네이트",
      "락토바실러스/소이밀크발효여과물",
      "프로판다이올",
      "돌콩수",
      "프로필렌글라이콜",
      "바실러스/소이빈발효추출물",
      "콩추출물",
      "부틸렌글라이콜",
      "시트릭애씨드",
      "트로메타민",
      "레시틴",
      "커피콩추출물",
      "하이드롤라이즈드콩단백질추출물",
      "팥추출물",
      "녹두씨추출물",
      "하이드롤라이즈드완두콩단백질",
      "피토스테롤",
      "올리브오일",
      "스쿠알란",
      "시어버터",
      "세라마이드엔피",
      "헥실렌글라이콜",
      "다이소듐이디티에이",
      "카프릴릴글라이콜",
      "1,2-헥산다이올",
      "에틸헥실글리세린"
    ],
  });
});
