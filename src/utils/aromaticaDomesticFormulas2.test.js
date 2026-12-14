import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const cases = [
  {
    "id": "listed:e01d85994a14a6006c5b7496",
    "name": "아로마티카 바이탈라이징 로즈마리 탄력 앰플",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "2148",
    "listingUrl": "https://aromatica.co/product/detail.html?product_no=2148",
    "evidenceUrl": "https://aromatica.co/product/detail.html?product_no=2148",
    "hydrationSignal": true,
    "ingredients": [
      "정제수",
      "메틸프로판다이올",
      "글리세린",
      "프로판다이올",
      "판테놀",
      "1,2-헥산다이올",
      "부틸렌글라이콜",
      "나이아신아마이드",
      "아이리쉬모스추출물",
      "자일리톨",
      "사탕수수추출물",
      "로즈마리잎오일(600ppm)",
      "하이드롤라이즈드식물성단백질",
      "로즈마리추출물(300ppm)",
      "소듐하이알루로네이트",
      "카카오추출물",
      "병풀잎추출물",
      "베타인",
      "폴리글리세릴-10라우레이트",
      "스쿠알란",
      "하이드로제네이티드레시틴",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "알지닌",
      "카프릴릭/카프릭트라이글리세라이드",
      "알란토인",
      "다이메틸아이소소바이드",
      "에틸헥실글리세린",
      "말토덱스트린",
      "폴리쿼터늄-51",
      "소듐폴리아크릴레이트",
      "마데카소사이드",
      "아데노신",
      "글루코실루틴",
      "팔미토일트라이펩타이드-5",
      "글리세릴아크릴레이트/아크릴릭애씨드코폴리머",
      "세라마이드엔피",
      "하이드록시피나콜론레티노에이트",
      "소듐파이테이트",
      "덱스트린",
      "아시아티코사이드",
      "베타-글루칸",
      "사이아노코발아민",
      "소듐스테아로일글루타메이트",
      "토코페롤",
      "리모넨"
    ]
  },
  {
    "id": "listed:bd9f7ed77d92959182ad41e3",
    "name": "아로마티카 글로우 비타 파우더 워시 오렌지&네롤리",
    "category": "cleanser",
    "volume": "60g",
    "sourceProductId": "2371",
    "listingUrl": "https://aromatica.co/product/detail.html?product_no=2371",
    "evidenceUrl": "https://www.aromatica.co/product/detail.html?cate_no=1516&display_group=1&product_no=2371",
    "hydrationSignal": false,
    "ingredients": [
      "옥수수전분",
      "소듐코코일이세티오네이트",
      "소듐라우로일글루타메이트",
      "다이글리세린",
      "실리카",
      "귤껍질가루",
      "알란토인",
      "말토덱스트린",
      "덱스트린",
      "레몬껍질가루",
      "파파인",
      "비터오렌지꽃오일",
      "오렌지껍질오일",
      "3-O-에틸아스코빅애씨드",
      "치자추출물",
      "카프릴로일살리실릭애씨드",
      "시트릭애씨드",
      "글루코노락톤",
      "살리실릭애씨드",
      "아스코빅애씨드"
    ]
  },
  {
    "id": "listed:d46ef7a644b5daeba85056c9",
    "name": "아로마티카 바이탈라이징 로즈마리 3X 에센스",
    "category": "serum",
    "volume": "100ml",
    "sourceProductId": "2801",
    "listingUrl": "https://aromatica.co/product/detail.html?product_no=2801",
    "evidenceUrl": "https://aromatica.co/product/detail.html?product_no=2801",
    "hydrationSignal": true,
    "ingredients": [
      "바실러스/로즈마리잎/콩발효추출여과물(681,037ppm)",
      "1,2-헥산다이올",
      "다이프로필렌글라이콜",
      "글리세린",
      "나이아신아마이드",
      "로즈마리잎추출물(17,000ppm)",
      "에틸헥실글리세린",
      "아데노신"
    ]
  }
];

test.each(cases)('publishes the verified domestic Aromatica formula for $name without recommendation approval', expected => {
  const item = getRoutineLookupProduct(expected.id);
  expect(item).toMatchObject({
    id: expected.id,
    name: expected.name,
    brand: '아로마티카',
    category: expected.category,
    volume: expected.volume,
    sourceProductId: expected.sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({
    name: expected.name,
    category: expected.category,
    volume: expected.volume,
    sourceUrl: expected.evidenceUrl,
    evidenceUrl: expected.evidenceUrl,
    hydrationSignal: expected.hydrationSignal,
  });
  expect(formula.ingredients).toEqual(expected.ingredients);
  expect(products.some(product => product.id === expected.id)).toBe(false);
});
