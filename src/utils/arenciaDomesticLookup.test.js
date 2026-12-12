import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const newlyListed = [
  { id: 'listed:24a262aab98051297ce3dec2', volume: '50g', sourceProductId: '212' },
  { id: 'listed:3b162a0dd23d83ad0653cc58', volume: '110ml', sourceProductId: '145' },
  { id: 'listed:3daad8e9da7b1ce47d5e1026', volume: '50ml', sourceProductId: '208' },
  { id: 'listed:57c16a59f0e66b3ebbe216ea', volume: '200ml', sourceProductId: '143' },
];

test.each(newlyListed)('keeps the domestic Arencia search-only moisturizer isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({
    id: expected.id,
    brand: '아렌시아',
    brandAlias: 'ARENCIA',
    category: 'moisturizer',
    volume: expected.volume,
    sourceProductId: expected.sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(item.image).toContain('arencia.com/web/product/');
  expect(exactRoutineLookupProducts(item.name, 'moisturizer')).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ['moisturizer']).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('preserves the existing Arencia product IDs and excludes the new moisturizers from unrelated filters', () => {
  for (const id of [
    'lookup:arencia:78',
    'lookup:arencia:42',
    'lookup:arencia:48',
    'listed:1ae3c9f7debf07141ac60720',
    'listed:0718fbadd454ddba7d06bb34',
    'listed:7c47ebbfe985ecb857c056a2',
    'listed:f4027edbd2fefa5f1e39c6f8',
  ]) {
    expect(getRoutineLookupProduct(id)?.id).toBe(id);
  }
  for (const expected of newlyListed) {
    const item = getRoutineLookupProduct(expected.id);
    for (const category of ['cleanser', 'toner', 'serum']) {
      expect(searchRoutineProducts(item.name, 12, false, [category]).matches).not.toContain(item);
    }
  }
});
