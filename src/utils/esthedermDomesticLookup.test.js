import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { getRankedProductCandidates } from './routineRecommendation';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    id: 'listed:30e536fd267caff897aebd38',
    name: '에스테덤 퓨어 클렌징 폼',
    category: 'cleanser',
    otherCategory: 'toner',
    sourceProductId: '113',
    volume: '150ml',
    listingUrl: 'https://naosmall.kr/product/detail.html?product_no=113',
  },
  {
    id: 'listed:755d601c4342dbe86df4e39d',
    name: '에스테덤 카밍 리하이드레이팅 로션',
    category: 'toner',
    otherCategory: 'serum',
    sourceProductId: '1392',
    volume: '200ml',
    listingUrl: 'https://naosmall.kr/product/detail.html?product_no=1392',
  },
  {
    id: 'listed:7aebe78eb8d5f6303fc10e67',
    name: '에스테덤 인텐시브 비타민 E2 세럼',
    category: 'serum',
    otherCategory: 'moisturizer',
    sourceProductId: '1510',
    volume: '30ml',
    listingUrl: 'https://naosmall.kr/product/detail.html?product_no=1510',
  },
  {
    id: 'listed:14b1038f16d884e3f6afacab',
    name: '에스테덤 리프트 앤 리페어 크림',
    category: 'moisturizer',
    otherCategory: 'cleanser',
    sourceProductId: '1345',
    volume: '50ml',
    listingUrl: 'https://naosmall.kr/product/detail.html?product_no=1345',
  },
  {
    id: 'listed:041164faea168777a10b9952',
    name: '에스테덤 셀룰러 컨센트레이트 세럼',
    category: 'serum',
    otherCategory: 'toner',
    sourceProductId: '1402',
    volume: '30ml',
    listingUrl: 'https://naosmall.kr/product/detail.html?product_no=1402',
  },
];

test.each(cases)('preserves Esthederm domestic search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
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
  const recommendationCategory = category === 'moisturizer' ? 'cream' : category;
  expect(getRankedProductCandidates(recommendationCategory, 100).map(candidate => candidate.id)).not.toContain(id);
});
