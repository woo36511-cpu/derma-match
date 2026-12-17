import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    "id": "listed:a76fd4f9701188f079f0a31c",
    "name": "에센허브 블랙 스네일 시그니처 리프트 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "579",
    "volume": "50ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EB%B8%94%EB%9E%99-%EC%8A%A4%EB%84%A4%EC%9D%BC-%EC%8B%9C%EA%B7%B8%EB%8B%88%EC%B2%98-%EB%A6%AC%ED%94%84%ED%8A%B8-%ED%81%AC%EB%A6%BC-50ml/579/category/101/display/1/"
  },
  {
    "id": "listed:ad15782ede8a6f050d06e6f5",
    "name": "에센허브 뮤코리추얼 앰플",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "577",
    "volume": "120ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EB%AE%A4%EC%BD%94%EB%A6%AC%EC%B6%94%EC%96%BC-%EC%95%B0%ED%94%8C-120ml/577/category/101/display/1/"
  },
  {
    "id": "listed:e17e8bd1a95afff7e81f4e27",
    "name": "에센허브 딥코어 하이드라 앰플",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "576",
    "volume": "120ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EB%94%A5%EC%BD%94%EC%96%B4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%EC%95%B0%ED%94%8C-120ml/576/category/101/display/1/"
  },
  {
    "id": "listed:5ba0c4ff96cc53379687b562",
    "name": "에센허브 딥코어 하이드라 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "575",
    "volume": "100ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EB%94%A5%EC%BD%94%EC%96%B4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%ED%81%AC%EB%A6%BC-100ml/575/category/101/display/1/"
  },
  {
    "id": "listed:44e522a3451370e59ddf07bd",
    "name": "에센허브 레몬 딜 멜팅 버터 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "530",
    "volume": "55ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EB%A0%88%EB%AA%AC-%EB%94%9C-%EB%A9%9C%ED%8C%85-%EB%B2%84%ED%84%B0-%ED%81%AC%EB%A6%BC-55ml-2027-07-16%EA%B9%8C%EC%A7%80/530/category/101/display/1/"
  },
  {
    "id": "listed:64fd13f4a7a90302d080a7b4",
    "name": "에센허브 애니타임 퀵 멀티 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "502",
    "volume": "100ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EC%95%A0%EB%8B%88%ED%83%80%EC%9E%84-%ED%80%B5-%EB%A9%80%ED%8B%B0-%ED%81%AC%EB%A6%BC-100ml-2027-11-27%EA%B9%8C%EC%A7%80/502/category/101/display/1/"
  },
  {
    "id": "listed:3e23c960c7b66aefd7564a8b",
    "name": "에센허브 로즈마리 바이탈 휘핑 팩 클렌저",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "549",
    "volume": "100ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%EB%A1%9C%EC%A6%88%EB%A7%88%EB%A6%AC-%EB%B0%94%EC%9D%B4%ED%83%88-%ED%9C%98%ED%95%91-%ED%8C%A9-%ED%81%B4%EB%A0%8C%EC%A0%80-100ml-2027-10-28%EA%B9%8C%EC%A7%80/549/category/101/display/1/"
  },
  {
    "id": "listed:276edccff5de4a0e60509172",
    "name": "에센허브 티트리 리페어 솔루션 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "561",
    "volume": "50ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%86%94%EB%A3%A8%EC%85%98-%ED%81%AC%EB%A6%BC-50ml/561/category/101/display/1/"
  },
  {
    "id": "listed:7f459bb7649792112b231bc9",
    "name": "에센허브 퀵 앤 딥 버블 에센스 히비스커스 콜라겐",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "580",
    "volume": "97ml",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%ED%80%B5-%EC%95%A4-%EB%94%A5-%EB%B2%84%EB%B8%94-%EC%97%90%EC%84%BC%EC%8A%A4-97ml-%ED%9E%88%EB%B9%84%EC%8A%A4%EC%BB%A4%EC%8A%A4-%EC%BD%9C%EB%9D%BC%EA%B2%90/580/category/101/display/1/"
  },
  {
    "id": "listed:32660faf43cebfa584fdaa23",
    "name": "에센허브 티트리 마일드 클리어 패드",
    "category": "toner",
    "otherCategory": "cleanser",
    "sourceProductId": "396",
    "volume": "160ml / 60매",
    "listingUrl": "https://www.amicosmetic.co.kr/product/%EC%97%90%EC%84%BC%ED%97%88%EB%B8%8C-%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EB%A7%88%EC%9D%BC%EB%93%9C-%ED%81%B4%EB%A6%AC%EC%96%B4-%ED%8C%A8%EB%93%9C-160ml-60%EB%A7%A4/396/category/101/display/1/"
  }
];

test.each(cases)('preserves Essenherb domestic search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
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
