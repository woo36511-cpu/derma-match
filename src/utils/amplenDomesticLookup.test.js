import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  ['listed:299b33ca16e25b5ce19795a9', '앰플엔 히알루론샷 토너 220ml', 'toner', 'FCXA010100', '220ml'],
  ['listed:bd9792273af89cb8a267bd25', '앰플엔 퓨리파잉샷 호박효소 파우더 클렌저', 'cleanser', 'FCXG060500', '50g'],
  ['listed:461e3f24c6aace7e913c7704', '앰플엔 퓨리파잉샷 크림 클렌저', 'cleanser', 'FCXG060102', '150ml'],
];

test.each(cases)('registers %s in search and preserves search-only routine access', (id, name, category, sourceProductId, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    brand: '앰플엔',
    brandAlias: 'AMPOULE:N',
    category,
    sourceProductId,
    volume,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toMatch(/^https:\/\/coreanamall\.com\/upload\/item\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  const otherCategory = category === 'toner' ? 'cleanser' : 'toner';
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test('keeps the malformed official toner declaration unpublished', () => {
  const product = getRoutineLookupProduct('listed:299b33ca16e25b5ce19795a9');
  expect(readOfficialFormula(null, product)).toBeNull();
});
