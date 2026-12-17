import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const id = 'listed:6e2c436dd0f866431ac3ad33';

test('publishes the current Korean 75g Im From Vitamin Tree Water-Gel formula without changing recommendation eligibility', () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name: '아임프롬 비타민 트리 워터젤 어드밴스드',
    brand: '아임프롬',
    brandAlias: "I'm From",
    category: 'moisturizer',
    volume: '75g',
    sourceProductId: '235',
    listingUrl: 'https://www.imfrom.co.kr/product/detail.html?product_no=235',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(product.name, 'moisturizer')).toContain(product);
  expect(searchRoutineProducts('아임프롬 비타민 트리 워터젤', 12, false, ['moisturizer']).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);

  const formula = readOfficialFormula(null, product, Date.parse('2026-12-13T08:00:00Z'));
  expect(formula).toMatchObject({
    name: product.name,
    category: 'moisturizer',
    volume: '75g',
    sourceUrl: product.listingUrl,
    evidenceUrl: 'https://m.imfrom.co.kr/product/detail.html?cate_no=166&display_group=1&product_no=235',
    hydrationSignal: true,
  });
  expect(formula.ingredients).toHaveLength(30);
  expect(formula.ingredients.slice(0, 10)).toEqual([
    '정제수',
    '나이아신아마이드',
    '다이프로필렌글라이콜',
    '프로판다이올',
    '1,2-헥산다이올',
    '펜틸렌글라이콜',
    '글리세린',
    '비타민나무추출물(498ppm)',
    '하이드롤라이즈드하이알루로닉애씨드',
    '판테놀',
  ]);
  expect(readOfficialFormula(null, { ...product, volume: '100g' }, Date.parse('2026-12-13T08:00:00Z'))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
