import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test('finds the Aestura 200g cleansing foam without changing its use or review status', () => {
  const id = 'listed:fce4b0e294b05ade4dad4b1c4';
  const name = '에스트라 아토베리어365 클렌징폼';
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    category: 'cleanser',
    volume: '200g',
    sourceProductId: '1145',
    listingUrl: 'https://www.aestura.com/web/product/view.do?prdSeq=1145',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(name, 'cleanser')).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ['moisturizer']).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
