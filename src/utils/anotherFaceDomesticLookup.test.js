import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  ['listed:e4b35f725038ee37e05fbc36', '어나더페이스 펩타테놀 수분 밸런스 크림 50ml', 'moisturizer', '12', '50ml'],
  ['listed:95f2462f94537a67e45f6328', '어나더페이스 펩타테놀 수분 밸런스 클렌징 오일 300ml', 'cleanser', '15', '300ml'],
  ['listed:3d26206ac4272a21de91429f', '어나더페이스 펩타테놀 수분 밸런스 클렌징 폼 150ml', 'cleanser', '18', '150ml'],
  ['listed:4ee352c82378640387493321', '어나더페이스 나이아치온 빛 세럼 40g', 'serum', '33', '40g'],
  ['listed:8a92b46bb55b59f2c23d294a', '어나더페이스 나이아치온 빛 크림 50ml', 'moisturizer', '34', '50ml'],
  ['listed:1e9f01b0972f4cf067a6ed92', '어나더페이스 나이아치온 빛 클렌징 젤 150ml', 'cleanser', '37', '150ml'],
  ['listed:c7034f3455453b335618a64f', '어나더페이스 나이아치온 빛 클렌징 워터 500ml', 'cleanser', '38', '500ml'],
];

const formulaPendingIds = cases.slice(0, 4).map(([id]) => id);

test.each(cases)('preserves search and routine access for %s without recommendation approval', (id, name, category, sourceProductId, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, sourceProductId, volume, listingOnly: true, formulaVerified: false });
  expect(product.listingUrl).toContain(`/${sourceProductId}/`);
  expect(product.image).toMatch(/^https:\/\/ecimg\.cafe24img\.com\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  const otherCategory = category === 'cleanser' ? 'serum' : 'cleanser';
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(formulaPendingIds)('keeps %s pending until a complete domestic formula is verified', id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});
