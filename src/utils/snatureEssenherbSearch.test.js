import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    "id": "listed:439afe5e469deb78fc25d5e0",
    "name": "에스네이처 아쿠아 스쿠알란 판테놀 아이크림 포 페이스 밤",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "136",
    "volume": "25g",
    "listingUrl": "https://snature.co.kr/product/detail.html?cate_no=75&display_group=1&product_no=136"
  },
  {
    "id": "listed:8659885579a5782aba6c23aa",
    "name": "에센허브 퀵 앤 딥 버블 에센스 필링 AHA",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "82",
    "volume": "32ml",
    "listingUrl": "https://essenherb.co.kr/new/?idx=82"
  },
  {
    "id": "listed:8b7ca530a5e3adbd33039dbb",
    "name": "에센허브 퀵 앤 딥 버블 에센스 필링 AHA",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "81",
    "volume": "97ml",
    "listingUrl": "https://essenherb.co.kr/new/?idx=81"
  },
  {
    "id": "listed:c4c954f3d8af0f41eb493f74",
    "name": "에센허브 퀵 앤 딥 버블 에센스 카밍 티트리",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "80",
    "volume": "32ml",
    "listingUrl": "https://essenherb.co.kr/new/?idx=80"
  },
  {
    "id": "listed:748c772e15cbb23c59443c16",
    "name": "에센허브 퀵 앤 딥 버블 에센스 카밍 티트리",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "79",
    "volume": "97ml",
    "listingUrl": "https://essenherb.co.kr/new/?idx=79"
  },
  {
    "id": "listed:e68fb4a18efa5b814f18d77a",
    "name": "에센허브 퀵 앤 딥 버블 에센스 글로우 나이아신",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "78",
    "volume": "32ml",
    "listingUrl": "https://essenherb.co.kr/new/?idx=78"
  },
  {
    "id": "listed:d8842cff5b2863da5ce3ab21",
    "name": "에센허브 퀵 앤 딥 버블 에센스 글로우 나이아신",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "77",
    "volume": "97ml",
    "listingUrl": "https://essenherb.co.kr/new/?idx=77"
  }
];

test.each(cases)('preserves domestic search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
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
  const query = `${name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
