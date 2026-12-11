import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const domesticItems = [
  {
    id: 'listed:b74e866bdbee86ae050f00ad',
    category: 'toner',
    volume: '300ml',
    sourceProductId: '2172588',
  },
  {
    id: 'listed:ecd29d15f6ff9a31ca2c4d7d',
    category: 'moisturizer',
    volume: '70ml',
    sourceProductId: '2172455',
  },
];

test.each(domesticItems)('keeps the domestic SO NATURAL search-only item isolated from recommendation data', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(expected.id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ ...expected, listingOnly: true, formulaVerified: false });
  expect(item.image).toContain('sonatural.co.kr/shopimages/');
  expect(exactRoutineLookupProducts(item.name, expected.category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [expected.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === expected.id)).toBe(false);
});

test('does not place the SO NATURAL toner and moisturizer in each other\'s filters', () => {
  const toner = getRoutineLookupProduct('listed:b74e866bdbee86ae050f00ad');
  const moisturizer = getRoutineLookupProduct('listed:ecd29d15f6ff9a31ca2c4d7d');
  expect(searchRoutineProducts(toner.name, 12, false, ['moisturizer']).matches).not.toContain(toner);
  expect(searchRoutineProducts(moisturizer.name, 12, false, ['toner']).matches).not.toContain(moisturizer);
});
