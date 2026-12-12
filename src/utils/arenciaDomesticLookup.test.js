import { createHash } from 'crypto';
import { products } from '../data/products';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const newlyListed = [
  {
    id: 'listed:f2fc8c97cd861259235d4aeb',
    category: 'cleanser',
    volume: '120g',
    sourceProductId: '134',
  },
  {
    id: 'listed:879293810ccbb3dae7089bd4',
    category: 'toner',
    volume: '100ml',
    sourceProductId: '201',
  },
  {
    id: 'listed:35fcfc0b62cb8e65cbabddb5',
    category: 'serum',
    volume: '30ml',
    sourceProductId: '116',
  },
  {
    id: 'listed:5946e5fedf8fa323239d16e0',
    category: 'moisturizer',
    volume: '50g',
    sourceProductId: '212',
  },
];

test.each(newlyListed)('keeps the domestic Arencia search-only item isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({
    id: expected.id,
    brand: '아렌시아',
    brandAlias: 'Arencia',
    category: expected.category,
    volume: expected.volume,
    sourceProductId: expected.sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(item.image).toContain('arencia.co.kr/web/product/');
  expect(exactRoutineLookupProducts(item.name, expected.category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [expected.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const reviewed = publishedFormulas[expected.id];
  const reviewedAt = reviewed ? Date.parse(reviewed.checkedAt) : undefined;
  expect(readOfficialFormula(null, item, reviewedAt)).toBe(reviewed ?? null);
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('preserves existing official Arencia IDs', () => {
  for (const id of [
    'listed:1ae3c9f7debf07141ac60720',
    'listed:0718fbadd454ddba7d06bb34',
    'listed:bd6f42c271f11a5da279a7f4',
    'listed:ad95df80af45256838805087',
    'listed:7c47ebbfe985ecb857c056a2',
    'listed:f4027edbd2fefa5f1e39c6f8',
  ]) {
    expect(getRoutineLookupProduct(id)?.id).toBe(id);
  }
});

test('keeps the newly listed Arencia items out of unrelated filters', () => {
  for (const expected of newlyListed) {
    const item = getRoutineLookupProduct(expected.id);
    for (const category of ['cleanser', 'toner', 'serum', 'moisturizer'].filter(value => value !== expected.category)) {
      expect(searchRoutineProducts(item.name, 12, false, [category]).matches).not.toContain(item);
    }
  }
});

test.each([["listed:f2fc8c97cd861259235d4aeb",21,"홍차추출물(10ppm)"],["listed:879293810ccbb3dae7089bd4",41,"3-O-에틸아스코빅애씨드"],["listed:35fcfc0b62cb8e65cbabddb5",49,"다이소듐이디티에이"],["listed:5946e5fedf8fa323239d16e0",47,"토마토추출물"]])('publishes the full Korean Arencia declaration for %s', (id, count, lastIngredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.filter(ingredient => ingredient === '1,2-헥산다이올')).toHaveLength(1);
  expect(formula.ingredients).not.toContain('1');
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: '999ml' }, checkedAt)).toBeNull();
});
