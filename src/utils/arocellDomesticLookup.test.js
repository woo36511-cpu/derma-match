import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const searchProducts = [
  ['listed:e29d00addafadadedcbfcde1', '1219', 'cleanser'],
  ['listed:007484994c7226d4d52a1fb0', '1228', 'toner'],
  ['listed:850e1d999d78729c82980fdc', '473', 'serum'],
  ['listed:f30333c8d1d41d8e0f2c8008', '701', 'moisturizer'],
  ['listed:b22ef458bf47cd640cd2821a', '784', 'moisturizer'],
  ['listed:8cb8513d372d97fe048a4d99', '2830', 'serum'],
];

test.each(searchProducts)('keeps domestic search product %s addressable without enabling recommendations', (id, sourceProductId, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, category, listingOnly: true, formulaVerified: false });
  expect(id).toBe(`listed:${createHash('sha256').update(product.listingUrl).digest('hex').slice(0, 24)}`);
  expect(product.image).toMatch(/^https:\/\/[^/]+\/web\/product\/big\//);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ['sunscreen']).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(item => item.id === id)).toBe(false);
});

const pendingFormulaIds = searchProducts.slice(2).map(([id]) => id);

test.each(pendingFormulaIds)('keeps the unreviewed Arocell follow-up %s without an active formula', id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});
