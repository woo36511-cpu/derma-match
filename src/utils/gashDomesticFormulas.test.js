import listedFormulaSources from '../data/listedFormulaSources.json';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const cases = [
  {
    "id": "listed:f5aa351f826ab8c820a61002",
    "name": "가쉬 타겟티드 하이드로 리빌드 블래미쉬 겔토너",
    "category": "toner",
    "volume": "30ml",
    "sourceProductId": "420",
    "listingUrl": "https://gearbygash.com/product/%ED%83%80%EA%B2%9F%ED%8B%B0%EB%93%9C-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%A6%AC%EB%B9%8C%EB%93%9C-%EB%B8%94%EB%9E%98%EB%AF%B8%EC%89%AC-%EA%B2%94%ED%86%A0%EB%84%88-30ml/420/",
    "evidenceUrl": "https://glre191224.mycafe24.com/gash/06/mini/19.jpg",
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
    ],
    "hydrationSignal": true
  },
  {
    "id": "listed:2d7143b1ba0071665b7be058",
    "name": "가쉬 타겟티드 하이드로 리빌드 브라이트닝 겔토너",
    "category": "toner",
    "volume": "30ml",
    "sourceProductId": "421",
    "listingUrl": "https://gearbygash.com/product/%ED%83%80%EA%B2%9F%ED%8B%B0%EB%93%9C-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%A6%AC%EB%B9%8C%EB%93%9C-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EA%B2%94%ED%86%A0%EB%84%88-30ml/421/",
    "evidenceUrl": "https://glre191224.mycafe24.com/gash/07/mini/19.jpg",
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
    ],
    "hydrationSignal": true
  },
  {
    "id": "listed:b2edcaa1256d698ed2de1537",
    "name": "가쉬 더블 샷 프렙 패드",
    "category": "toner",
    "volume": "10매",
    "sourceProductId": "407",
    "listingUrl": "https://gearbygash.com/product/%EB%8D%94%EB%B8%94-%EC%83%B7-%ED%94%84%EB%A0%99-%ED%8C%A8%EB%93%9C-10ea/407/",
    "evidenceUrl": "https://glre191224.mycafe24.com/gash/11/GS/DPP_12.jpg",
    "ingredients": [
      "정제수",
      "글리세린",
      "부틸렌글라이콜",
      "메틸프로판다이올",
      "1,2-헥산다이올",
      "프로판다이올",
      "트레할로오스",
      "판테놀",
      "베타인",
      "에리스리톨",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "알란토인",
      "에틸헥실글리세린",
      "카페인",
      "파파야열매추출물",
      "다이소듐이디티에이",
      "카보머",
      "알지닌",
      "소듐디엔에이",
      "글루코노락톤",
      "소듐하이알루로네이트",
      "폴리글루타믹애씨드",
      "녹차카테킨",
      "판토락톤",
      "커피콩추출물",
      "메틸다이아이소프로필프로피온아마이드",
      "카프릴릴글라이콜"
    ],
    "hydrationSignal": true
  }
];

test.each(cases)('publishes the verified domestic GASH formula for $name without recommendation approval', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(item).toMatchObject({
    id: expected.id,
    name: expected.name,
    brand: '가쉬',
    category: expected.category,
    volume: expected.volume,
    listingUrl: expected.listingUrl,
    listingOnly: true,
    formulaVerified: false,
  });

  expect(listedFormulaSources[expected.id]).toMatchObject({
    sourceProductId: expected.sourceProductId,
    listingUrl: expected.listingUrl,
    sourceMarket: 'KR',
  });

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({
    name: expected.name,
    category: expected.category,
    volume: expected.volume,
    sourceUrl: expected.listingUrl,
    evidenceUrl: expected.evidenceUrl,
    hydrationSignal: expected.hydrationSignal,
  });
  expect(formula.ingredients).toEqual(expected.ingredients);
  expect(products.some(product => product.id === expected.id)).toBe(false);
});
