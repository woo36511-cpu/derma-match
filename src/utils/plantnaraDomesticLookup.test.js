import { createHash } from 'crypto';
import { products } from '../data/products';
import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

test.each([
  ['listed:d58c9e24114dace5a8714ea0', '식물나라 뽀얀쌀 효소 파우더 클렌저', 'cleanser', '50g', 'A000000216496', 22, '옥수수전분', '쌀아미노산'],
  ['listed:e2466f5caec94654f89b46ac', '식물나라 뽀얀쌀 맑은톤 로션', 'moisturizer', '300ml', 'A000000201011', 36, '정제수', '포타슘하이알루로네이트'],
])('keeps the reviewed domestic Plantnara SKU %s searchable and available for saved routines', (id, name, category, volume, sourceProductId, ingredientCount, firstIngredient, lastIngredient) => {
  const listingUrl = `https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=${sourceProductId}`;
  const item = getRoutineLookupProduct(id);
  expect(id).toBe(`listed:${createHash('sha256').update(listingUrl).digest('hex').slice(0, 24)}`);
  expect(item).toMatchObject({ id, name, category, volume, sourceProductId, listingUrl, listingOnly: true, formulaVerified: false });
  expect(item.image).toContain(sourceProductId);
  expect(exactRoutineLookupProducts(name, category)).toContain(item);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(name, 12, false, [category === 'cleanser' ? 'moisturizer' : 'toner']).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(publishedFormulas[id]);
  expect(formula).toMatchObject({ name, category, volume, sourceUrl: listingUrl });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(formula.ingredients[0]).toBe(firstIngredient);
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test('keeps the gel cream ID while correcting its search category', () => {
  const id = 'listed:6d24f8c573c9b135134e791b';
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    category: 'moisturizer',
    volume: '100ml',
    sourceProductId: 'A000000252722',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(searchRoutineProducts('식물나라 어린녹차 촉촉 진정 젤 크림', 12, false, ['moisturizer']).matches).toContain(item);
  expect(searchRoutineProducts('식물나라 어린녹차 촉촉 진정 젤 크림', 12, false, ['toner']).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
