import { createHash } from 'crypto';
import { products } from '../data/products';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([
  ['listed:c81809de35ab23eca71327c7', '시카고 시카 클리어링 버블 클렌저', 'cleanser', '200ml', '2428'],
  ['listed:757653ae4564e2dc27c4796a', '시카고 시카 더블 이펙트 앰플', 'serum', '30ml', '2356'],
])('keeps the domestic Cicago SKU %s searchable and available for saved routines', (id, name, category, volume, sourceProductId) => {
  const listingUrl = `https://www.isoi.co.kr/product/goods_detail?goods_no=${sourceProductId}`;
  const item = getRoutineLookupProduct(id);
  expect(id).toBe(`listed:${createHash('sha256').update(listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ id, name, category, volume, sourceProductId, listingUrl, listingOnly: true, formulaVerified: false });
  expect(item.image).toContain(`/product/thumb/${sourceProductId}_`);
  expect(exactRoutineLookupProducts(name, category)).toContain(item);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(name, 12, false, ['moisturizer']).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(publishedFormulas[id]);
  expect(formula).toMatchObject({ name, category, volume, sourceUrl: listingUrl });
  expect(formula.ingredients.length).toBe(id === 'listed:c81809de35ab23eca71327c7' ? 22 : 28);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
