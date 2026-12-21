import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct } from './routineLookup';

const cases = [
  {
    "id": "listed:a7eccbdfa01f03e20e999939",
    "name": "[미백/잡티케어] 가쉬 타겟티드 브라이트닝 겔 미스트 100ml",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000251806",
    "sourceUrl": "https://gearbygash.com/product/detail.html?product_no=74",
    "evidenceUrl": "https://zigzag.kr/catalog/products/167610777",
    "ingredients": [
      "정제수",
      "트라이프로필렌글라이콜",
      "프로판다이올",
      "글리세레스-26",
      "나이아신아마이드",
      "메틸프로판다이올",
      "부틸렌글라이콜",
      "자일리톨",
      "1,2-헥산다이올",
      "글리세린",
      "소듐클로라이드",
      "글리세레스-25피씨에이아이소스테아레이트",
      "하이드록시아세토페논",
      "젤란검",
      "비타민나무수",
      "에틸헥실글리세린",
      "아데노신",
      "비파나무잎추출물",
      "다이소듐이디티에이",
      "향료",
      "메틸다이아이소프로필프로피온아마이드",
      "스피어민트추출물",
      "베타-글루칸",
      "하이알루로닉애씨드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "소듐하이알루로네이트",
      "옥수수커넬추출물",
      "프룩탄",
      "글루코오스",
      "글루타티온"
    ]
  },
  {
    "id": "listed:bb8d9400c79206fea832f594",
    "name": "[진정/흔적케어] 가쉬 타겟티드 블레미쉬 겔 미스트 100ml",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000251814",
    "sourceUrl": "https://gearbygash.com/product/detail.html?product_no=73",
    "evidenceUrl": "https://zigzag.kr/catalog/products/167610935",
    "ingredients": [
      "정제수",
      "트라이프로필렌글라이콜",
      "글리세레스-26",
      "프로판다이올",
      "메틸프로판다이올",
      "나이아신아마이드",
      "부틸렌글라이콜",
      "자일리톨",
      "1,2-헥산다이올",
      "글리세린",
      "소듐클로라이드",
      "글리세레스-25피씨에이아이소스테아레이트",
      "하이드록시아세토페논",
      "젤란검",
      "온천수",
      "에틸헥실글리세린",
      "아데노신",
      "치자추출물",
      "다이소듐이디티에이",
      "향료",
      "메틸다이아이소프로필프로피온아마이드",
      "덱스트린",
      "베타-글루칸",
      "하이알루로닉애씨드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "소듐하이알루로네이트",
      "옥수수커넬추출물",
      "설퍼콜로이드",
      "결명자추출물",
      "쇠뜨기추출물",
      "퀼라자껍질추출물",
      "프룩탄",
      "비누풀뿌리추출물",
      "글루코오스",
      "왕질경이잎추출물",
      "실버위드추출물",
      "헤스페리딘",
      "석시닉애씨드"
    ]
  }
];

test.each(cases)('connects the exact domestic GASH 100ml formula for $id', ({ id, name, listingUrl, sourceUrl, evidenceUrl, ingredients }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category: 'toner', volume: '100ml', listingUrl });
  expect(exactRoutineLookupProducts(name, 'toner')).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toMatchObject({ sourceUrl, evidenceUrl, volume: '100ml', ingredients });
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test('keeps the unconfirmed GASH 100ml pore formula pending', () => {
  expect(readOfficialFormula(null, getRoutineLookupProduct('listed:afd2cc542ab824428d2beaed'))).toBeNull();
});
