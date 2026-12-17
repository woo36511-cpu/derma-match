import listedFormulaSources from '../data/listedFormulaSources.json';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const cases = [
  {
    "id": "listed:d301540819347c5d5c01b115",
    "name": "가히 링클바운스 콜라겐 미스트앰플",
    "category": "toner",
    "volume": "120ml",
    "sourceProductId": "177",
    "listingUrl": "https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%EB%A7%81%ED%81%B4%EB%B0%94%EC%9A%B4%EC%8A%A4-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%AF%B8%EC%8A%A4%ED%8A%B8%EC%95%B0%ED%94%8C-120ml/177/",
    "evidenceUrl": "https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%EB%A7%81%ED%81%B4%EB%B0%94%EC%9A%B4%EC%8A%A4-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%AF%B8%EC%8A%A4%ED%8A%B8%EC%95%B0%ED%94%8C-120ml/177/",
    "ingredients": [
      "정제수",
      "프로판다이올",
      "부틸렌글라이콜",
      "나이아신아마이드",
      "1,2-헥산다이올",
      "콜라겐추출물(4,500ppm)",
      "접시꽃추출물",
      "칸디다 봄비콜라/글루코오스/메틸레이프씨데이트발효물",
      "쌀배아오일",
      "타라열매추출물",
      "코토니추출물",
      "녹차추출물",
      "클로렐라 불가리스추출물",
      "오미자추출물",
      "울금뿌리추출물",
      "하이드롤라이즈드콜라겐(0.00001ppm)",
      "지치뿌리추출물",
      "소듐하이알루로네이트",
      "하이알루로닉애씨드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "폴리글리세릴-2올리에이트",
      "피이지-60하이드로제네이티드캐스터오일",
      "세테아릴아이소노나노에이트",
      "옥틸도데세스-16",
      "세테아레스-20",
      "에틸헥실글리세린",
      "글리세린",
      "글리세릴스테아레이트",
      "아데노신",
      "소듐시트레이트",
      "세테아레스-12",
      "세틸팔미테이트",
      "시트릭애씨드",
      "수용성프로테오글리칸",
      "하이드롤라이즈드소듐하이알루로네이트",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "피이지-9다이글리시딜에터/소듐하이알루로네이트크로스폴리머",
      "포타슘하이알루로네이트",
      "소듐아세틸레이티드하이알루로네이트",
      "소듐디엔에이",
      "다이메틸실란올하이알루로네이트",
      "세테아릴알코올",
      "다이소듐이디티에이",
      "페녹시에탄올",
      "벤조익애씨드",
      "소듐벤조에이트",
      "향료",
      "치자추출물"
    ],
    "hydrationSignal": true
  },
  {
    "id": "listed:ab5cbe89e0d5832b5b4bc7ea",
    "name": "[피지쏙/온열딥클렌징] 가히 히트 딥 아보카도 클렌징오일 200ml",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "215",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000225937",
    "officialUrl": "https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%ED%9E%88%ED%8A%B8-%EB%94%A5-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-200ml/215/category/72/display/1/",
    "evidenceUrl": "https://kahicosmetics.co.kr/product/%EA%B0%80%ED%9E%88-%ED%9E%88%ED%8A%B8-%EB%94%A5-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-200ml/215/category/72/display/1/",
    "ingredients": [
      "다이프로필렌글라이콜",
      "글리세린",
      "부틸렌글라이콜",
      "피이지-6카프릴릭/카프릭글리세라이즈",
      "포트마리골드꽃오일",
      "아보카도오일",
      "칸디다 봄비콜라/글루코오스/메틸레이프씨데이트발효물",
      "포도씨오일",
      "병풀잎추출물",
      "해바라기씨오일",
      "폴리글리세릴-10베헤네이트/에이코사디오에이트",
      "향료"
    ],
    "hydrationSignal": false
  }
];

test.each(cases)('publishes the exact domestic KAHI formula for $name without recommendation approval', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(item).toMatchObject({
    id: expected.id,
    name: expected.name,
    brand: '가히',
    category: expected.category,
    volume: expected.volume,
    listingUrl: expected.listingUrl,
    listingOnly: true,
    formulaVerified: false,
  });

  expect(listedFormulaSources[expected.id]).toMatchObject({
    sourceProductId: expected.sourceProductId,
    volume: expected.volume,
    listingUrl: expected.listingUrl,
    officialUrl: expected.officialUrl ?? expected.listingUrl,
    sourceMarket: 'KR',
  });

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({
    name: expected.name,
    category: expected.category,
    volume: expected.volume,
    sourceUrl: expected.officialUrl ?? expected.listingUrl,
    evidenceUrl: expected.evidenceUrl,
    hydrationSignal: expected.hydrationSignal,
  });
  expect(formula.ingredients).toEqual(expected.ingredients);
  expect(products.some(product => product.id === expected.id)).toBe(false);
});
