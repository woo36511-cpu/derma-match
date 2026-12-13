import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  ['listed:e00dafe424f2823beb558972', '애즈이즈투비 pH 밸런싱 젤 클렌저', 'cleanser', '142'],
  ['listed:74c05d43c43cba9f5bba3b53', '애즈이즈투비 포레스트 릴렉싱 토너', 'toner', '385'],
  ['listed:5dfac2976537f8dcf33f5df5', '애즈이즈투비 아하 퓨리파잉 토너', 'toner', '89'],
  ['listed:743e14a2f18db5dbce79ae08', '애즈이즈투비 로즈 인퓨전 크림', 'moisturizer', '112'],
];

test.each(cases)('registers %s in search and preserves search-only routine access', (id, name, category, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(product.image).toMatch(/^https:\/\/asis-tobe\.co\.kr\/web\/product\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  const otherCategory = category === 'toner' ? 'cleanser' : 'toner';
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  'listed:e09ce09a639f175175bad95d',
  'listed:e4655034fc8a809351d75a8e',
  'listed:b46adf6eabe5264537f212a9',
])('preserves existing ASIS TOBE retail lookup %s', id => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand: '애즈이즈투비' });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});

const reviewedFormulaCases = [
  ['listed:e00dafe424f2823beb558972', 34],
  ['listed:5dfac2976537f8dcf33f5df5', 25],
];

const unreviewedFormulaIds = [
  'listed:74c05d43c43cba9f5bba3b53',
  'listed:743e14a2f18db5dbce79ae08',
];

test.each(reviewedFormulaCases)('publishes the reviewed formula for %s', (id, ingredientCount) => {
  const formula = readOfficialFormula(null, getRoutineLookupProduct(id));
  expect(formula).not.toBeNull();
  expect(formula.ingredients).toHaveLength(ingredientCount);
});

test('keeps ASIS TOBE products without a complete exact disclosure unverified', () => {
  const formulas = unreviewedFormulaIds.map(id => readOfficialFormula(null, getRoutineLookupProduct(id)));
  expect(formulas).toEqual(unreviewedFormulaIds.map(() => null));
});
