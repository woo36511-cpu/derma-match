import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([["listed:a44014cb994fe52571fc8b96","2212","cleanser"],["listed:a09e67190652c8efab5833b7","2477","serum"],["listed:6d8a525fed0968f759a04ed3","2419","moisturizer"]])(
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
    expect(readOfficialFormula(null, item)).toBeNull();
    expect(products.some(product => product.id === id)).toBe(false);
  },
);
