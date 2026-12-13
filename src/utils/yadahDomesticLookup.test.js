import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const id = 'listed:c2c9c545b0ffd2d3837edfa1';
const name = '야다 비타민 씨 30 다크 스팟 코렉팅 밤';

test('registers the current Korean YADAH correcting balm as search-only moisturizer', () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    brand: '야다',
    brandAlias: 'YADAH',
    category: 'moisturizer',
    sourceProductId: '574',
    volume: '10g',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.listingUrl).toContain('/574/category/365/display/1/');
  expect(product.image).toBe('https://www.yadah.co.kr/web/product/big/202610/58a0b4a8f68ce3367fdd11cb64434e3f.jpg');
  expect(exactRoutineLookupProducts(name, 'moisturizer')).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ['moisturizer']).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ['serum']).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
