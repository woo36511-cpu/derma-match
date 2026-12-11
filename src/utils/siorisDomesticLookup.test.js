import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([
  ['listed:59ad305f882c7c2e06d7acdf', '시오리스 타마누오일 피부장벽 보습크림', 'moisturizer', '50ml', '19'],
  ['listed:67348133bb9363f6b5811037', '시오리스 귀리,쌀분말 저자극 각질제거 스크럽', 'cleanser', '45g', '44'],
])('finds the domestic Sioris listing %s without granting recommendation eligibility', (id, name, category, volume, sourceProductId) => {
  const listingUrl = `https://sioris.co.kr/product/detail.html?product_no=${sourceProductId}`;
  const item = getRoutineLookupProduct(id);
  expect(id).toBe(`listed:${createHash('sha256').update(listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ id, name, category, volume, sourceProductId, listingUrl, listingOnly: true, formulaVerified: false });
  expect(item.image).toMatch(/^https:\/\/sioris\.co\.kr\/web\/product\/big\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(item);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
