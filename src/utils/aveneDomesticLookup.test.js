import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([
  ['listed:e8a797f2a269db78c770e1e3', 'A000000159838', '200ml'],
  ['listed:762e1433f6c555b97514ecfe', 'A000000148112', '400ml'],
  ['listed:19d959e29b58d6178ae167d1', 'F469645566', '200ml'],
])('preserves the exact Avène search and saved routine identity %s', (id, sourceProductId, volume) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, sourceProductId, volume, category: 'cleanser', listingOnly: true, formulaVerified: false });
  expect(item.image).toMatch(/^https:/);
  expect(exactRoutineLookupProducts(item.name, 'cleanser')).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ['cleanser']).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ['moisturizer']).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test('keeps existing Avène facial cleanser records addressable', () => {
  expect(getRoutineLookupProduct('lookup:avene:3282770037111')?.id).toBe('lookup:avene:3282770037111');
  expect(getRoutineLookupProduct('lookup:avene:3282770390179')?.id).toBe('lookup:avene:3282770390179');
});
