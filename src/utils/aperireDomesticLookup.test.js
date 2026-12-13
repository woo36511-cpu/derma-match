import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const listingUrl = 'https://aperire.co.kr/product/%ED%81%B4%EB%A6%AC%EC%96%B4%EB%9F%B0%EC%8A%A4-%EB%AF%B8%EB%9D%BC%ED%81%B4%EB%8D%B0%EC%9D%B4-%EB%A3%A8%ED%8A%B8-%EC%97%90%EC%84%BC%EC%8A%A4-%ED%86%A0%EB%84%88-%EB%AF%B8%EC%8A%A4%ED%8A%B8-50ml/109/category/59/display/1/';
const id = 'listed:2d4c016c7548d25359e4b192';

test('publishes the domestic Aperire toner mist without granting recommendation eligibility', () => {
  expect(id).toBe(`listed:${createHash('sha256').update(listingUrl).digest('hex').slice(0, 24)}`);

  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    name: '아페리레 미라클데이 루트 에센스 토너 미스트',
    brand: '아페리레',
    brandAlias: 'APERIRE',
    category: 'toner',
    volume: '50ml',
    sourceProductId: '109',
    listingUrl,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(item.image).toBe('https://aperire.co.kr/web/product/small/202504/dd14abe864f73e0f646e00dfb156dd59.jpg');
  expect(exactRoutineLookupProducts(item.name, 'toner')).toContain(item);
  expect(searchRoutineProducts('아페리레 토너 미스트', 12, false, ['toner']).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
