import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const id = 'listed:9c0206d2226002549ec42933';

test('publishes the 80g domestic ATRUE cream under its existing search ID', () => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, category: 'moisturizer', volume: '80g', listingUrl: 'https://atrue.co.kr/product/detail.html?cate_no=42&display_group=1&product_no=66' });
  expect(searchRoutineProducts('에이트루 오리진 카밍 릴리프 크림').matches.map(product => product.id)).toContain(id);
  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({ volume: '80g', sourceUrl: 'https://atrue.co.kr/product/detail.html?cate_no=63&display_group=1&product_no=66', evidenceUrl: 'https://onnuristore.com/goods/125790' });
  expect(formula.ingredients).toHaveLength(36);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(2283216624);
  expect(products.some(product => product.id === id)).toBe(false);
});
