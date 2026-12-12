import { createHash } from 'crypto';
import { products } from '../data/products';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const newlyListed = [
  { id: 'listed:55e8b3b279679f46efbb9d05', category: 'serum', volume: '30ml', sourceProductId: '117' },
  { id: 'listed:6360979ff31a485a3140337c', category: 'moisturizer', volume: '150ml', sourceProductId: '295' },
  { id: 'listed:3174070f424efd63040c1b09', category: 'moisturizer', volume: '50g', sourceProductId: '377' },
];

test.each(newlyListed)('keeps the domestic Anua search-only item isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ ...expected, brand: '아누아', brandAlias: 'ANUA', listingOnly: true, formulaVerified: false });
  expect(item.image).toContain('anua.kr/web/product/');
  expect(exactRoutineLookupProducts(item.name, expected.category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [expected.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  if (expected.sourceProductId === '295') {
    const reviewed = publishedFormulas[expected.id];
    expect(readOfficialFormula(null, item, Date.parse(reviewed.checkedAt))).toBe(reviewed);
  } else {
    expect(readOfficialFormula(null, item)).toBeNull();
  }
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('preserves the existing IDs used for exact Anua duplicates', () => {
  for (const id of [
    'lookup:anua:347',
    'lookup:anua:348',
    'lookup:anua:349',
    'lookup:anua:350',
    'lookup:anua:363',
    'listed:ebf7cca84ec1fd3994c05716',
    'listed:b7be2dd386e8b6c185937dbe',
  ]) {
    expect(getRoutineLookupProduct(id)?.id).toBe(id);
  }
});

test('keeps the newly listed Anua items out of unrelated filters', () => {
  for (const expected of newlyListed) {
    const item = getRoutineLookupProduct(expected.id);
    for (const category of ['cleanser', 'toner', 'serum', 'moisturizer'].filter(value => value !== expected.category)) {
      expect(searchRoutineProducts(item.name, 12, false, [category]).matches).not.toContain(item);
    }
  }
});
