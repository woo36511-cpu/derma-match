import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const searchProducts = [
  ['listed:3b162a0dd23d83ad0653cc58', '145', 'moisturizer'],
  ['listed:3daad8e9da7b1ce47d5e1026', '208', 'moisturizer'],
  ['listed:57c16a59f0e66b3ebbe216ea', '143', 'moisturizer'],
];

test.each(searchProducts)('keeps domestic search product %s addressable without enabling recommendations', (id, sourceProductId, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, category, listingOnly: true, formulaVerified: false });
  expect(id).toBe(`listed:${createHash('sha256').update(product.listingUrl).digest('hex').slice(0, 24)}`);
  expect(product.image).toMatch(/^https:\/\/arencia\.com\/web\/product\/(?:big|small)\//);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ['sunscreen']).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(item => item.id === id)).toBe(false);
});
