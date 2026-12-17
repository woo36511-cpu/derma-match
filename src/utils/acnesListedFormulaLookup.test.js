import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const id = 'listed:42c3ecd18e299590047f2104';
const listingUrl = 'https://itempage3.auction.co.kr/DetailView.aspx?itemno=C979748778';
const sourceUrl = 'https://item.gmarket.co.kr/Item?goodsCode=2077200623';
const checkedAt = Date.parse('2026-12-13T08:47:29.278Z');

test('matches the current Korean Acnes Moisture Fluid 150ml disclosure to its existing search ID', () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name: '아크네스 모이스처 플루이드',
    category: 'moisturizer',
    volume: '150ml',
    sourceProductId: 'C979748778',
    listingUrl,
    listingOnly: true,
  });
  expect(searchRoutineProducts(product.name, 12, false, ['moisturizer']).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, checkedAt);
  expect(formula).toMatchObject({ sourceUrl, evidenceUrl: listingUrl, volume: '150ml' });
  expect(formula.ingredients).toHaveLength(44);
  expect(formula.ingredients.slice(0, 6)).toEqual([
    '정제수', '글리세린', '프로판다이올', '페닐트라이메티콘', '1,2-헥산다이올', '판테놀',
  ]);
  expect(formula.ingredients.slice(-4)).toEqual([
    '다이소듐이디티에이', '징크옥사이드', '하이알루로닉애씨드', '라즈베리케톤',
  ]);
  expect(readOfficialFormula(null, { ...product, volume: '200ml' }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
