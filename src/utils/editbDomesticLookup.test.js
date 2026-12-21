import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const cases = [
  {
    "id": "listed:99dd34cfc822068d61b70c76",
    "name": "에딧비 PDRN 라이스 토닝 부스터 에센스",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "78",
    "volume": "200ml",
    "listingUrl": "https://editb.co.kr/product/%EC%97%90%EB%94%A7%EB%B9%84-pdrn-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%ED%86%A0%EB%8B%9D-%EB%B6%80%EC%8A%A4%ED%84%B0-%EC%97%90%EC%84%BC%EC%8A%A4-200ml/78/category/63/display/1/"
  },
  {
    "id": "listed:55770b9f588719d7b007c43c",
    "name": "에딧비 PDRN 라이스 글로우 버블 세럼",
    "category": "serum",
    "otherCategory": "cleanser",
    "sourceProductId": "77",
    "volume": "95ml",
    "listingUrl": "https://editb.co.kr/product/%EC%97%90%EB%94%A7%EB%B9%84-pdrn-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%EA%B8%80%EB%A1%9C%EC%9A%B0-%EB%B2%84%EB%B8%94-%EC%84%B8%EB%9F%BC-95ml/77/category/63/display/1/"
  },
  {
    "id": "listed:425ca529a94da85d9e041017",
    "name": "에딧비 PDRN 라이스 리페어 캡슐 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "76",
    "volume": "50ml",
    "listingUrl": "https://editb.co.kr/product/%EC%97%90%EB%94%A7%EB%B9%84-pdrn-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%BA%A1%EC%8A%90-%ED%81%AC%EB%A6%BC-50ml/76/category/63/display/1/"
  },
  {
    "id": "listed:64db7e39f7c7dc29d580c148",
    "name": "에딧비 수분 장벽 팡 히알루론산 판테놀 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "56",
    "volume": "100ml",
    "listingUrl": "https://editb.co.kr/product/%EC%88%98%EB%B6%84-%EC%9E%A5%EB%B2%BD-%ED%8C%A1-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%ED%8C%90%ED%85%8C%EB%86%80-%ED%81%AC%EB%A6%BC/56/category/63/display/1/"
  },
  {
    "id": "listed:3e640c48f15592c5000c8480",
    "name": "에딧비 보습 진정 쑥 세라마이드 크림",
    "category": "moisturizer",
    "otherCategory": "cleanser",
    "sourceProductId": "57",
    "volume": "100ml",
    "listingUrl": "https://editb.co.kr/product/%EB%B3%B4%EC%8A%B5-%EC%A7%84%EC%A0%95-%EC%91%A5-%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%ED%81%AC%EB%A6%BC/57/category/63/display/1/"
  },
  {
    "id": "listed:42d7c355da5301ca7383e95c",
    "name": "에딧비 진정 톡 시카 어성초 트러블 패드",
    "category": "toner",
    "otherCategory": "cleanser",
    "sourceProductId": "54",
    "volume": "70매",
    "listingUrl": "https://editb.co.kr/product/%EC%A7%84%EC%A0%95-%ED%86%A1-%EC%8B%9C%EC%B9%B4-%EC%96%B4%EC%84%B1%EC%B4%88-%ED%8A%B8%EB%9F%AC%EB%B8%94-%ED%8C%A8%EB%93%9C/54/category/63/display/1/"
  },
  {
    "id": "listed:59a7a1adccda59f1647041c5",
    "name": "에딧비 조이풀 당근 포밍 젤 클렌저",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "61",
    "volume": "150ml",
    "listingUrl": "https://editb.co.kr/product/%EC%A1%B0%EC%9D%B4%ED%92%80-%EB%8B%B9%EA%B7%BC-%ED%8F%AC%EB%B0%8D-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80/61/category/63/display/1/"
  },
  {
    "id": "listed:12ebeec38b07631ccda8debf",
    "name": "에딧비 조이풀 하트 올인원 클렌징 패드",
    "category": "cleanser",
    "otherCategory": "serum",
    "sourceProductId": "52",
    "volume": "30매",
    "listingUrl": "https://editb.co.kr/product/%EC%A1%B0%EC%9D%B4%ED%92%80-%ED%95%98%ED%8A%B8-%EC%98%AC%EC%9D%B8%EC%9B%90-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8C%A8%EB%93%9C/52/category/63/display/1/"
  }
];

test.each(cases)('preserves EDIT.B search and routine access for $id without recommendation approval', ({ id, name, category, otherCategory, sourceProductId, volume, listingUrl }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    category,
    sourceProductId,
    volume,
    listingUrl,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toMatch(/^https:\/\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});


const reviewedId = 'listed:64db7e39f7c7dc29d580c148';

const cleanserDisclosures = [
  {
    "id": "listed:59a7a1adccda59f1647041c5",
    "volume": "150ml",
    "sourceUrl": "https://editb.co.kr/product/%EC%A1%B0%EC%9D%B4%ED%92%80-%EB%8B%B9%EA%B7%BC-%ED%8F%AC%EB%B0%8D-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80/61/category/63/display/1/",
    "ingredients": [
      "정제수",
      "소듐C14-16올레핀설포네이트",
      "다이실록세인",
      "글리세린",
      "다이소듐라우레스설포석시네이트",
      "아크릴레이트코폴리머",
      "트로메타민",
      "포타슘코코일글리시네이트",
      "테트라데센",
      "향료",
      "헥사데센",
      "하이드록시아세토페논",
      "포타슘코코에이트",
      "잔탄검",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "살리실릭애씨드",
      "당근수(980ppm)",
      "에틸헥실글리세린",
      "카올린",
      "벤토나이트",
      "다이소듐이디티에이",
      "1,2-헥산다이올",
      "아이비고드열매추출물",
      "한련초추출물",
      "부틸렌글라이콜",
      "인도멀구슬나무잎추출물",
      "인도멀구슬나무꽃추출물",
      "울금뿌리추출물",
      "소듐하이알루로네이트",
      "병풀추출물",
      "홀리바질잎추출물",
      "호장근뿌리추출물",
      "알란토인",
      "당근추출물(10ppm)",
      "황금추출물",
      "녹차추출물",
      "스페인감초뿌리추출물",
      "메틸프로판다이올",
      "참산호말추출물",
      "마트리카리아꽃추출물",
      "로즈마리잎추출물",
      "포도추출물",
      "사탕수수추출물",
      "사과추출물"
    ]
  },
  {
    "id": "listed:12ebeec38b07631ccda8debf",
    "volume": "30매",
    "sourceUrl": "https://editb.co.kr/product/%EC%A1%B0%EC%9D%B4%ED%92%80-%ED%95%98%ED%8A%B8-%EC%98%AC%EC%9D%B8%EC%9B%90-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8C%A8%EB%93%9C/52/category/63/display/1/",
    "ingredients": [
      "정제수",
      "세틸에틸헥사노에이트",
      "메틸프로판다이올",
      "폴리글리세릴-6카프릴레이트",
      "폴리글리세릴-10라우레이트",
      "소듐벤조에이트",
      "판테놀",
      "알란토인",
      "카프릴릴글라이콜",
      "시트릭애씨드",
      "다이포타슘글리시리제이트",
      "소듐시트레이트",
      "해바라기씨오일",
      "아보카도오일",
      "살구씨오일",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "포도추출물",
      "버지니아풍년화추출물",
      "녹차추출물",
      "얌빈뿌리추출물",
      "꽃양배추추출물",
      "당아욱잎추출물",
      "아이슬란드이끼추출물",
      "칼라민"
    ]
  }
];

const reviewedIds = new Set([reviewedId, ...cleanserDisclosures.map(({ id }) => id)]);

test.each(cases.filter(({ id }) => !reviewedIds.has(id)))('keeps the unreviewed EDIT.B formula pending for $id', ({ id }) => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test('connects the domestic 100ml panthenol cream disclosure in the declared order', () => {
  const product = getRoutineLookupProduct(reviewedId);
  expect(readOfficialFormula(null, product)).toMatchObject({
    name: product.name,
    volume: '100ml',
    category: 'moisturizer',
    sourceUrl: 'https://editb.co.kr/product/%EC%88%98%EB%B6%84-%EC%9E%A5%EB%B2%BD-%ED%8C%A1-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%ED%8C%90%ED%85%8C%EB%86%80-%ED%81%AC%EB%A6%BC/56/category/63/display/1/',
    ingredients: [
          "정제수",
          "글리세린",
          "세틸에틸헥사노에이트",
          "부틸렌글라이콜",
          "프로판다이올",
          "펜타에리스리틸테트라에틸헥사노에이트",
          "카프릴릭/카프릭트라이글리세라이드",
          "베타-시토스테롤",
          "판테놀(10,000ppm)",
          "세테아릴올리베이트",
          "메틸트라이메티콘",
          "솔비탄올리베이트",
          "하이드록시에틸아크릴레이트/소듐아크릴로일다이메틸타우레이트코폴리머",
          "다이프로필렌글라이콜",
          "다이펜타에리스리틸펜타아이소노나노에이트",
          "카보머",
          "트로메타민",
          "하이드록시아세토페논",
          "자일리톨",
          "카프릴릴글라이콜",
          "에리스리톨",
          "빙하수",
          "글리세릴글루코사이드",
          "에틸헥실글리세린",
          "솔비탄아이소스테아레이트",
          "소듐파이테이트",
          "덱스트린",
          "소듐하이알루로네이트(100ppm)",
          "알로에베라잎추출물",
          "유칼립투스잎추출물",
          "레몬그라스추출물",
          "콘민트추출물",
          "1,2-헥산다이올",
          "치자추출물",
          "다이포타슘글리시리제이트",
          "병풀추출물",
          "토코페롤",
          "쇠비름추출물",
          "하이드록시프로필트라이모늄하이알루로네이트(0.01ppm)",
          "마데카소사이드",
          "하이드롤라이즈드하이알루로닉애씨드(0.001ppm)",
          "소듐아세틸레이티드하이알루로네이트(0.001ppm)",
          "하이알루로닉애씨드(0.00025ppm)",
          "마데카식애씨드",
          "하이드롤라이즈드소듐하이알루로네이트(0.0001ppm)",
          "아시아티코사이드",
          "아시아틱애씨드",
          "소듐하이알루로네이트크로스폴리머(0.0001ppm)",
          "포타슘하이알루로네이트(0.00002ppm)"
    ],
  });
});

test.each(cleanserDisclosures)('connects the full domestic cleanser disclosure for $id', ({ id, volume, sourceUrl, ingredients }) => {
  const product = getRoutineLookupProduct(id);
  expect(readOfficialFormula(null, product)).toMatchObject({
    name: product.name,
    category: 'cleanser',
    volume,
    sourceUrl,
    ingredients,
  });
});
