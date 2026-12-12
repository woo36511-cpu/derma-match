import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const domesticItems = [
  { id: 'listed:91e639c0b9775b90ef21ebb0', category: 'toner', volume: '250ml', sourceProductId: '347' },
  { id: 'listed:c5d97627fe13961b3a293306', category: 'moisturizer', volume: '150ml', sourceProductId: '350' },
  { id: 'listed:447a823b1ee67ec9842ce7b5', category: 'serum', volume: '50ml', sourceProductId: '349' },
  { id: 'listed:57b816d0c27a5e16df9100fc', category: 'cleanser', volume: '40g', sourceProductId: '348' },
  { id: 'listed:575684402dd00ec3bf87e3ff', category: 'moisturizer', volume: '100ml', sourceProductId: '363' },
];

test.each(domesticItems)('keeps the domestic Anua search-only item isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ ...expected, brand: '아누아', brandAlias: 'ANUA', listingOnly: true, formulaVerified: false });
  expect(item.image).toContain('anua.kr/web/product/');
  expect(exactRoutineLookupProducts(item.name, expected.category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [expected.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('keeps Anua items out of unrelated filters', () => {
  for (const expected of domesticItems) {
    const item = getRoutineLookupProduct(expected.id);
    for (const category of ['cleanser', 'toner', 'serum', 'moisturizer'].filter(value => value !== expected.category)) {
      expect(searchRoutineProducts(item.name, 12, false, [category]).matches).not.toContain(item);
    }
  }
});
