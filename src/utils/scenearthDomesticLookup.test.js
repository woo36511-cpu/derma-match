import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const domesticItems = [
  { id: 'listed:e8ead17cd9cc5401ba3ed0e3', category: 'cleanser', volume: '200ml', sourceProductId: '121' },
  { id: 'listed:f34ae86d0a28e38bece5a6d3', category: 'serum', volume: '30ml', sourceProductId: '156' },
  { id: 'listed:8238fd50155244ba8fee56cf', category: 'toner', volume: '60매', sourceProductId: '157' },
  { id: 'listed:5c8b8652f782be4e79ca7ba2', category: 'moisturizer', volume: '50ml', sourceProductId: '155' },
];

test.each(domesticItems)('keeps the domestic SCENEARTH search-only item isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ ...expected, brand: '씨널스', brandAlias: 'SCENEARTH', listingOnly: true, formulaVerified: false });
  expect(item.image).toContain('scenearth.co.kr/web/product/');
  expect(exactRoutineLookupProducts(item.name, expected.category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [expected.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('keeps the official toner pad and other SCENEARTH items out of unrelated filters', () => {
  for (const expected of domesticItems) {
    const item = getRoutineLookupProduct(expected.id);
    for (const category of ['cleanser', 'toner', 'serum', 'moisturizer'].filter(value => value !== expected.category)) {
      expect(searchRoutineProducts(item.name, 12, false, [category]).matches).not.toContain(item);
    }
  }
  expect(getRoutineLookupProduct('listed:8238fd50155244ba8fee56cf').name).toContain('토너패드');
});
