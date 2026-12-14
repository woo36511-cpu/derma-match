import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  ['listed:5d122e92346a236fab52a5c8', '어퓨 딥 클린 클렌징 오일 160ml', 'cleanser', 'BO00072509', '160ml'],
  ['listed:fe3c4282fb74f76d43fd8e1e', '어퓨 마데카소사이드 클렌징 폼 130ml', 'cleanser', 'BO00079854', '130ml'],
  ['listed:f51b50ed3846a69bda1700c3', '어퓨 난코 티트리 토너 210ml', 'toner', 'BO00113603', '210ml'],
  ['listed:18e2d5cff1ae8263d3e76715', '어퓨 하마멜리스 크림 50ml', 'moisturizer', 'BO00113580', '50ml'],
];

test.each(cases)('preserves search and routine access for %s without recommendation approval', (id, name, category, sourceProductId, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, sourceProductId, volume, listingOnly: true, formulaVerified: false });
  expect(product.listingUrl).toBe(`https://m.ableshop.kr/product/goods/view-goods?goodsId=${sourceProductId}`);
  expect(product.image).toMatch(/^https:\/\/static\.ableshop\.kr\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  const otherCategory = category === 'cleanser' ? 'serum' : 'cleanser';
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
