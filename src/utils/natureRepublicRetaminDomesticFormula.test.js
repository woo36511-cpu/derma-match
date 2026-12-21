import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct } from './routineLookup';

const cases = [
  {
    "id": "listed:0a9391af33fdf048e5452860",
    "name": "네이처리퍼블릭 더마솔루션 레타민 링클 크림, 70ml, 1개",
    "category": "moisturizer",
    "volume": "70ml",
    "listingUrl": "https://www.coupang.com/vp/products/8975344015",
    "sourceUrl": "https://www.naturerepublic.com/goods/goods/view?no=14789",
    "ingredients": [
      "정제수",
      "글리세린",
      "세테아릴알코올",
      "다이프로필렌글라이콜",
      "나이아신아마이드",
      "펜타에리스리틸테트라에틸헥사노에이트",
      "실리카",
      "카프릴릭/카프릭트라이글리세라이드",
      "폴리글리세릴-3메틸글루코오스다이스테아레이트",
      "1,2-헥산다이올",
      "퀸즈랜드넛오일",
      "시어버터",
      "클로렐라 불가리스추출물",
      "로즈마리잎오일",
      "마카다미아씨오일",
      "클레리오일",
      "라벤더오일",
      "황련뿌리추출물",
      "카카오추출물",
      "소듐하이알루로네이트",
      "키토산",
      "카프릴릴메티콘",
      "펜틸렌글라이콜",
      "세테아릴글루코사이드",
      "글리세릴스테아레이트에스이",
      "카프릴릴글라이콜",
      "글루코오스",
      "부틸렌글라이콜",
      "트로메타민",
      "프룩토올리고사카라이드",
      "프룩토오스",
      "펜타에리스리틸테트라-다이-t-부틸하이드록시하이드로신나메이트",
      "에틸헥실글리세린",
      "다이라우릴티오다이프로피오네이트",
      "아데노신",
      "소듐파이테이트",
      "하이드로제네이티드레시틴",
      "레티놀",
      "유채스테롤",
      "콜레스테롤",
      "폴리글리세릴-10라우레이트",
      "덱스트린",
      "피토스테릴/베헤닐/옥틸도데실라우로일글루타메이트",
      "알루미늄/마그네슘하이드록사이드스테아레이트",
      "포타슘세틸포스페이트",
      "토코페롤",
      "트리스(테트라메틸하이드록시피페리딘올)시트레이트",
      "레티닐팔미테이트",
      "폴리글리세릴-10다이아이소스테아레이트",
      "폴리글리세릴-10스테아레이트",
      "메나다이온",
      "판테놀",
      "소듐아스코빌포스페이트",
      "토코페릴아세테이트",
      "사이아노코발아민",
      "폴릭애씨드",
      "글리세릴아라키도네이트",
      "글리세릴리놀리네이트",
      "바이오틴",
      "카보머",
      "리날룰",
      "리모넨",
      "제라니올"
    ]
  }
];

test.each(cases)('connects the exact domestic formula for $id', ({ id, name, category, volume, listingUrl, sourceUrl, ingredients }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, volume, listingUrl });
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toMatchObject({
    sourceUrl,
    evidenceUrl: sourceUrl,
    volume,
    ingredients
  });
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
