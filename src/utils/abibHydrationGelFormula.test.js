import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const id = 'listed:8b53a9afe99832d483f4ee81';
const ingredients = [
  "정제수",
  "사이클로헥사실록세인",
  "글리세린",
  "부틸렌글라이콜",
  "다이카프릴릴에터",
  "펜틸렌글라이콜",
  "메틸프로판다이올",
  "1,2-헥산다이올",
  "나이아신아마이드",
  "하이드록시에틸아크릴레이트/소듐아크릴로일다이메틸타우레이트코폴리머",
  "아라키딜알코올",
  "하이드로제네이티드폴리아이소부텐",
  "세틸에틸헥사노에이트",
  "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
  "베헤닐알코올",
  "폴리글리세릴-3메틸글루코오스다이스테아레이트",
  "스테아릴알코올",
  "아이리쉬모스추출물",
  "아라키딜글루코사이드",
  "카프릴릴글라이콜",
  "폴리아크릴레이트-13",
  "메도우폼씨오일",
  "사탕수수추출물",
  "팔미틱애씨드",
  "에틸헥실글리세린",
  "스테아릭애씨드",
  "솔비탄아이소스테아레이트",
  "소듐파이테이트",
  "폴리글리세릴-10라우레이트",
  "에틸헥실팔미테이트",
  "백미꽃추출물",
  "베타-글루칸",
  "보검선인장추출물",
  "토코페롤",
  "흰목이버섯추출물",
  "접시꽃추출물",
  "쇠비름추출물",
  "드럼스틱씨추출물"
];

test('publishes the verified domestic Abib hydration gel formula without recommendation approval', () => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    name: '아비브 하이드레이션 겔 워터 튜브',
    brand: '아비브',
    category: 'moisturizer',
    volume: '75ml',
    sourceProductId: '17',
    listingOnly: true,
    formulaVerified: false,
  });

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({
    name: item.name,
    category: item.category,
    volume: item.volume,
    sourceUrl: item.listingUrl,
    evidenceUrl: 'https://pages.abib.com/product/detail.html?cate_no=211&display_group=1&product_no=17',
    hydrationSignal: true,
  });
  expect(formula.ingredients).toEqual(ingredients);
  expect(products.some(product => product.id === id)).toBe(false);
});
