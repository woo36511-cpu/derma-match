import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([
  ['listed:cbdc75a4bd530e98e53f91ec', '시모먼트 안티 트러블 브러쉬 클렌저', 'cleanser', '150ml', '329'],
  ['listed:10f8fde78e27b7ba91d0e8d1', '시모먼트 글루타치온 펄 화이트닝 크림', 'moisturizer', '50ml', '195'],
])('keeps %s searchable and routinable without granting recommendation eligibility', (id, name, category, volume, sourceProductId) => {
  const listingUrl = `https://shimoment.co.kr/product/detail.html?product_no=${sourceProductId}`;
  const product = getRoutineLookupProduct(id);
  expect(id).toBe(`listed:${createHash('sha256').update(listingUrl).digest('hex').slice(0, 24)}`);
  expect(product).toMatchObject({ id, name, category, volume, sourceProductId, listingUrl, listingOnly: true, formulaVerified: false });
  expect(product.image).toMatch(/^https:\/\/shimoment\.co\.kr\/web\/product\/big\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
