import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    "id": "listed:99dd34cfc822068d61b70c76",
    "name": "에딧비 PDRN 라이스 토닝 부스터 에센스",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "78",
    "volume": "200ml",
    "listingUrl": "https://editb.co.kr/product/%EC%97%90%EB%94%A7%EB%B9%84-pdrn-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%ED%86%A0%EB%8B%9D-%EB%B6%80%EC%8A%A4%ED%84%B0-%EC%97%90%EC%84%BC%EC%8A%A4-200ml/78/category/63/display/1/"
  },
  {
    "id": "listed:55770b9f588719d7b007c43c",
    "name": "에딧비 PDRN 라이스 글로우 버블 세럼",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "77",
    "volume": "95ml",
    "listingUrl": "https://editb.co.kr/product/%EC%97%90%EB%94%A7%EB%B9%84-pdrn-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%EA%B8%80%EB%A1%9C%EC%9A%B0-%EB%B2%84%EB%B8%94-%EC%84%B8%EB%9F%BC-95ml/77/category/63/display/1/"
  },
  {
    "id": "listed:425ca529a94da85d9e041017",
    "name": "에딧비 PDRN 라이스 리페어 캡슐 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "76",
    "volume": "50ml",
    "listingUrl": "https://editb.co.kr/product/%EC%97%90%EB%94%A7%EB%B9%84-pdrn-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%BA%A1%EC%8A%90-%ED%81%AC%EB%A6%BC-50ml/76/category/63/display/1/"
  },
  {
    "id": "listed:64db7e39f7c7dc29d580c148",
    "name": "에딧비 수분 장벽 팡 히알루론산 판테놀 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "56",
    "volume": "100ml",
    "listingUrl": "https://editb.co.kr/product/%EC%88%98%EB%B6%84-%EC%9E%A5%EB%B2%BD-%ED%8C%A1-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%ED%8C%90%ED%85%8C%EB%86%80-%ED%81%AC%EB%A6%BC/56/category/63/display/1/"
  },
  {
    "id": "listed:3e640c48f15592c5000c8480",
    "name": "에딧비 보습 진정 쑥 세라마이드 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "57",
    "volume": "100ml",
    "listingUrl": "https://editb.co.kr/product/%EB%B3%B4%EC%8A%B5-%EC%A7%84%EC%A0%95-%EC%91%A5-%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%ED%81%AC%EB%A6%BC/57/category/63/display/1/"
  },
  {
    "id": "listed:42d7c355da5301ca7383e95c",
    "name": "에딧비 진정 톡 시카 어성초 트러블 패드",
    "category": "toner",
    "otherCategory": "cleanser",
    "sourceProductId": "54",
    "volume": "70매",
    "listingUrl": "https://editb.co.kr/product/%EC%A7%84%EC%A0%95-%ED%86%A1-%EC%8B%9C%EC%B9%B4-%EC%96%B4%EC%84%B1%EC%B4%88-%ED%8A%B8%EB%9F%AC%EB%B8%94-%ED%8C%A8%EB%93%9C/54/category/63/display/1/"
  },
  {
    "id": "listed:59a7a1adccda59f1647041c5",
    "name": "에딧비 조이풀 당근 포밍 젤 클렌저",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "61",
    "volume": "150ml",
    "listingUrl": "https://editb.co.kr/product/%EC%A1%B0%EC%9D%B4%ED%92%80-%EB%8B%B9%EA%B7%BC-%ED%8F%AC%EB%B0%8D-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80/61/category/63/display/1/"
  },
  {
    "id": "listed:12ebeec38b07631ccda8debf",
    "name": "에딧비 조이풀 하트 올인원 클렌징 패드",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "52",
    "volume": "30매",
    "listingUrl": "https://editb.co.kr/product/%EC%A1%B0%EC%9D%B4%ED%92%80-%ED%95%98%ED%8A%B8-%EC%98%AC%EC%9D%B8%EC%9B%90-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8C%A8%EB%93%9C/52/category/63/display/1/"
  }
];

test.each(cases)('preserves EDIT.B search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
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
