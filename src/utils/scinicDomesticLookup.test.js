import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([
  ['listed:70b2c04bbb289054734ebd72', '싸이닉 더 심플 마일드 폼 클렌저', 'cleanser', '120ml', '51'],
  ['listed:f8dc8c56c93689d376a1b31d', '싸이닉 더 심플 카밍 토너', 'toner', '300ml', '45'],
  ['listed:78b0dc78f1a6568237d14a21', '싸이닉 히알스피큘 150샷', 'serum', '50ml', '154'],
  ['listed:6b5f8255c59f8819fdabd388', '싸이닉 더 심플 데일리 로션', 'moisturizer', '260ml', '15'],
  ['listed:47ebe9fc4c3dd2ec5813499d', '싸이닉 더 심플 베리어 크림', 'moisturizer', '40ml', '47'],
])('keeps the domestic Scinic SKU %s searchable and available for saved routines', (id, name, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(id).toBe(`listed:${createHash('sha256').update(item.listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ id, name, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(item.listingUrl).toContain('/product/');
  expect(item.listingUrl).toContain(`/${sourceProductId}/category/`);
  expect(item.image).toContain('/web/product/big/');
  expect(exactRoutineLookupProducts(name, category)).toContain(item);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(item);
  const otherCategory = category === 'cleanser' ? 'toner' : category === 'toner' ? 'serum' : 'cleanser';
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test('connects only the verified Scinic 120ml cleanser to its domestic declaration', () => {
  const item = getRoutineLookupProduct('listed:70b2c04bbb289054734ebd72');
  expect(readOfficialFormula(null, item)).toMatchObject({
    name: item.name,
    category: 'cleanser',
    volume: '120ml',
    sourceUrl: 'https://item.gmarket.co.kr/Item?goodsCode=1543246166',
    hydrationSignal: false,
    ingredients: expect.arrayContaining(['포타슘라우레스포스페이트']),
  });
});

test.each([
  'listed:f8dc8c56c93689d376a1b31d',
  'listed:78b0dc78f1a6568237d14a21',
  'listed:6b5f8255c59f8819fdabd388',
  'listed:47ebe9fc4c3dd2ec5813499d',
])('keeps the other Scinic SKU %s unverified', id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});
