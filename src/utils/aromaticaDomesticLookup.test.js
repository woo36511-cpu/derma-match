import { createHash } from 'crypto';
import { products } from '../data/products';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([["listed:a44014cb994fe52571fc8b96","2212","cleanser"],["listed:6d8a525fed0968f759a04ed3","2419","moisturizer"]])(
  'finds the exact Aromatica search product %s and preserves its saved routine identity',
  (id, sourceProductId, category) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({ id, sourceProductId, category, listingOnly: true, formulaVerified: false });
    expect(id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
    expect(item.image).toContain('aromatica.co/web/product/');
    expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, ['toner']).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(readOfficialFormula(null, item)).toBe(publishedFormulas[id]);
    expect(products.some(product => product.id === id)).toBe(false);
  },
);


test('keeps the overlapping Aromatica serum formula unverified until its official catalog identity is reconciled', () => {
  const id = 'listed:a09e67190652c8efab5833b7';
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, sourceProductId: '2477', category: 'serum', listingOnly: true, formulaVerified: false });
  expect(readOfficialFormula(null, item)).toBeNull();
});


test.each([
  ['listed:a44014cb994fe52571fc8b96', 50, '*리모넨'],
  ['listed:6d8a525fed0968f759a04ed3', 47, '*리날룰'],
])('publishes the full Korean Aromatica declaration for %s', (id, count, lastIngredient) => {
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
