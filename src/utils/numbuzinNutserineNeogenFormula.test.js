import verifiedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';
import { getRankedProductCandidates } from './routineRecommendation';

const reviewedCases = [
  {
    "id": "listed:8fcc8b2eeefc41431a3e7290",
    "name": "넘버즈인 5번 글루타치온씨 흔적 토닝 레이저 크림",
    "category": "moisturizer",
    "rankCategory": "cream",
    "volume": "50ml",
    "formulaId": "lookup:numbuzin:53",
    "count": 70,
    "hash": 124113906,
    "sourceUrl": "https://numbuzin.com/product/5%EB%B2%88-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8c-%ED%9D%94%EC%A0%81%ED%86%A0%EB%8B%9D-%EB%A0%88%EC%9D%B4%EC%A0%80%ED%81%AC%EB%A6%BC-50ml/53/"
  },
  {
    "id": "listed:d1599f5d827a93f47071776a",
    "name": "넘버즈인 5번 글루타치온씨 비타수액 에센셜 토너",
    "category": "toner",
    "rankCategory": "toner",
    "volume": "200ml",
    "formulaId": "lookup:numbuzin:49",
    "count": 35,
    "hash": 100723193,
    "sourceUrl": "https://www.numbuzin.com/product/5%EB%B2%88-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8c-%EB%B9%84%ED%83%80%EC%88%98%EC%95%A1-%EC%97%90%EC%84%BC%EC%85%9C-%ED%86%A0%EB%84%88-200ml/49/category/50/display/1/"
  },
  {
    "id": "listed:fc3d28ffa25bbd5a7ef13c12",
    "name": "넛세린 민트 초코 클렌징 팩 폼 130g",
    "category": "cleanser",
    "rankCategory": "cleanser",
    "volume": "130g",
    "formulaId": "listed:fc3d28ffa25bbd5a7ef13c12",
    "count": 38,
    "hash": 1926730407,
    "sourceUrl": "https://nutseline.com/product/detail.html?product_no=676"
  },
  {
    "id": "listed:0f1cfd6ebed9a5b4de9562a8",
    "name": "네오젠 리얼 비타민C 세럼, 32g, 1개",
    "category": "serum",
    "rankCategory": "serum",
    "volume": "32g",
    "formulaId": "listed:0f1cfd6ebed9a5b4de9562a8",
    "count": 32,
    "hash": 2463646918,
    "sourceUrl": "https://neogenlab.co.kr/product/%EB%A6%AC%EC%96%BC-%EB%B9%84%ED%83%80%EB%AF%BCc-%EC%84%B8%EB%9F%BC-30ml/527/"
  }
];

test.each(reviewedCases)('publishes the reviewed Korean formula for $id without granting recommendation eligibility', ({
  id, name, category, rankCategory, volume, formulaId, count, hash: expectedHash, sourceUrl,
}) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, category, volume, listingOnly: true });
  expect(searchRoutineProducts(name).matches.map(product => product.id)).toContain(id);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[formulaId]);
  expect(formula).toMatchObject({ category, volume, sourceUrl });
  expect(formula.ingredients).toHaveLength(count);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(expectedHash);
  expect(getRankedProductCandidates(rankCategory, 10).map(candidate => candidate.id)).not.toContain(id);
});

test('does not borrow a reviewed formula across a different product or size', () => {
  const toner = getRoutineLookupProduct('listed:d1599f5d827a93f47071776a');
  const serum = getRoutineLookupProduct('listed:0f1cfd6ebed9a5b4de9562a8');
  expect(readOfficialFormula(null, { ...toner, volume: '150ml' })).toBeNull();
  expect(readOfficialFormula(null, { ...serum, volume: '30ml' })).toBeNull();
});
