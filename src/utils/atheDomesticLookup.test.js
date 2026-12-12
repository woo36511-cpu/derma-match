import { createHash } from 'crypto';
import { products } from '../data/products';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const newlyListed = [
  {
    id: 'listed:ef970879c55040d5052c6edb',
    category: 'cleanser',
    volume: '120ml',
    sourceProductId: '4894666884',
    imageHost: 'gdimg.gmarket.co.kr',
  },
  {
    id: 'listed:55deeb13ce6014c6a5ad3443',
    category: 'serum',
    volume: '20ml',
    sourceProductId: '51',
    imageHost: 'athebeauty.com/web/product/',
  },
];

test.each(newlyListed)('keeps the domestic Athe search-only item isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({
    id: expected.id,
    brand: '아떼',
    brandAlias: 'ATHE',
    category: expected.category,
    volume: expected.volume,
    sourceProductId: expected.sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(item.image).toContain(expected.imageHost);
  expect(exactRoutineLookupProducts(item.name, expected.category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [expected.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const reviewed = publishedFormulas[expected.id];
  const reviewedAt = reviewed ? Date.parse(reviewed.checkedAt) : undefined;
  expect(readOfficialFormula(null, item, reviewedAt)).toBe(reviewed ?? null);
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('preserves the existing IDs used for exact Athe products', () => {
  for (const id of [
    'listed:a63623892cf1bdf5888bc479',
    'listed:1eb342c0db0298d3c3f4e355',
    'listed:12576750789b26cd51bc171d',
    'listed:5bdca30a3d51cfb71d8c41ec',
    'listed:b7dba42b2edfc2d31d32e942',
    'listed:66d7113a175bc5c8dde37462',
    'listed:4ab5f216a55cfda45c81f988',
  ]) {
    expect(getRoutineLookupProduct(id)?.id).toBe(id);
  }
});

test('keeps the newly listed Athe items out of unrelated filters', () => {
  for (const expected of newlyListed) {
    const item = getRoutineLookupProduct(expected.id);
    for (const category of ['cleanser', 'toner', 'serum', 'moisturizer'].filter(value => value !== expected.category)) {
      expect(searchRoutineProducts(item.name, 12, false, [category]).matches).not.toContain(item);
    }
  }
});
