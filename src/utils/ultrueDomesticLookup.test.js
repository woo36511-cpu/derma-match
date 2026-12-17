import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    "id": "listed:f9603e0c724cc8983724d466",
    "name": "아임쏘리포마이스킨 릴렉싱 토너 200ml",
    "category": "toner",
    "otherCategory": "cleanser",
    "sourceProductId": "1041",
    "volume": "200ml",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=166&display_group=1&product_no=1041"
  },
  {
    "id": "listed:5294e2135958d7079e68e497",
    "name": "아임쏘리포마이스킨 릴렉싱 시카 클렌징 폼 150ml",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "1000589567248",
    "volume": "150ml",
    "listingUrl": "https://www.ssg.com/item/itemView.ssg?itemId=1000589567248"
  },
  {
    "id": "listed:1d1a1463d9853189e463582b",
    "name": "아임쏘리포마이스킨 항산화 100시간 핑크락토앰플 30ml",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "1393",
    "volume": "30ml",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=192&display_group=1&product_no=1393"
  },
  {
    "id": "listed:7cf04d632749714a88cb163f",
    "name": "아임쏘리포마이스킨 화이트닝 집중케어 허니빔 앰플 30ml",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "707",
    "volume": "30ml",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=192&display_group=1&product_no=707"
  },
  {
    "id": "listed:63d09d02fd27d15aa478faa1",
    "name": "아임쏘리포마이스킨 데일리 수분공급 릴렉싱 크림 앰플 30ml",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "1276",
    "volume": "30ml",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?product_no=1276"
  },
  {
    "id": "listed:9ddf9257c44a7550234bea25",
    "name": "아임쏘리포마이스킨 디퍼핑 리부트 바나나 PDRN 크림 80g",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "1515",
    "volume": "80g",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=167&display_group=1&product_no=1515"
  },
  {
    "id": "listed:1fe9713d31b659c9bec6e07d",
    "name": "아임쏘리포마이스킨 캡처 스킨 릴리프 크림 50g",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "1360",
    "volume": "50g",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?product_no=1360"
  },
  {
    "id": "listed:fcf47ac6fcaa30d329d67752",
    "name": "아임쏘리포마이스킨 캡처 퍼밍 인리치드 크림 50g",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "1363",
    "volume": "50g",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=167&display_group=1&product_no=1363"
  },
  {
    "id": "listed:fb336cca6f42d3329ccfd094",
    "name": "아임쏘리포마이스킨 캡처 바이탈라이저 크림 50g",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "1362",
    "volume": "50g",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=167&display_group=1&product_no=1362"
  },
  {
    "id": "listed:2b812a9271d0be6e291a7908",
    "name": "아임쏘리포마이스킨 캡처 하이드레이팅 크림 50g",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "1361",
    "volume": "50g",
    "listingUrl": "https://imsorryformyskin.com/product/detail.html?cate_no=167&display_group=1&product_no=1361"
  }
];

test.each(cases)('preserves Ultrue search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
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
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
