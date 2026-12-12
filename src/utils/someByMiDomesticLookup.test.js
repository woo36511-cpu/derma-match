import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test('keeps the domestic Some By Mi foam searchable without recommendation approval', () => {
  const id = 'listed:b22b5c20f383378c41fed991';
  const item = getRoutineLookupProduct(id);
  expect(id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ id, category: 'cleanser', volume: '100ml', sourceProductId: '97', listingOnly: true, formulaVerified: false });
  expect(item.image).toContain('/web/product/big/');
  expect(exactRoutineLookupProducts(item.name, 'cleanser')).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ['cleanser']).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ['serum']).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toMatchObject({
    name: item.name, category: 'cleanser', volume: '100ml', sourceUrl: item.listingUrl, hydrationSignal: false,
    ingredients: expect.arrayContaining(['살리실릭애씨드(5,000 ppm)']),
  });
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test('preserves the saved 60g cream ID while correcting its category', () => {
  const id = 'listed:ef5e21fd986957ec9bd77006';
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, category: 'moisturizer' });
  expect(exactRoutineLookupProducts(item.name, 'serum')).not.toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ['moisturizer']).matches.some(product => product.category === 'moisturizer')).toBe(true);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
