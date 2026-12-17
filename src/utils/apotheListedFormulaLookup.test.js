import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const checkedAt = Date.parse('2026-12-13T14:45:27Z');
const cases = [
  {
    "id": "listed:493176fa2169e8d62a9743ca",
    "name": "아포테 튤립알엑스 피디알엔 파우더 클렌저",
    "category": "cleanser",
    "volume": "70g",
    "sourceProductId": "66",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=66",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=66",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260226/TulipRx_Cleanser_16-PRD.jpg",
    "count": 23,
    "first": [
      "옥수수전분",
      "소듐코코일이세티오네이트",
      "글루코오스",
      "소듐라우로일글루타메이트"
    ],
    "last": [
      "소듐디엔에이",
      "흑미추출물",
      "아사이팜열매추출물",
      "흑삼추출물"
    ]
  },
  {
    "id": "listed:aa3946266096244df3e1460b",
    "name": "아포테 튤립알엑스 피디알엔 레티날 나이트 셀 앰플",
    "category": "serum",
    "volume": "14ml",
    "sourceProductId": "68",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=68",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=68",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260508/TulipRx_Night_Ampoule_23-PRD.jpg",
    "count": 55,
    "first": [
      "정제수",
      "글리세린",
      "다이프로필렌글라이콜",
      "판테놀"
    ],
    "last": [
      "흑삼추출물",
      "소듐클로라이드",
      "베타-시토스테롤",
      "피토스테롤"
    ]
  },
  {
    "id": "listed:d5c9f38df60393e5e18fd70a",
    "name": "아포테 튤립알엑스 판테놀 브이크림",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "64",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=64",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=64",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260213/copy-1770950338-TulipRx_V_Cream_23-PRD.jpg",
    "count": 43,
    "first": [
      "정제수",
      "글리세린",
      "부틸렌글라이콜",
      "카프릴릭/카프릭트라이글리세라이드"
    ],
    "last": [
      "토코페롤",
      "흑미추출물",
      "아사이팜열매추출물",
      "흑삼추출물"
    ]
  },
  {
    "id": "listed:a5d8d85ba0d18f9d7f8861e0",
    "name": "아포테 바쿠카올 브라이트닝 스크럽 클렌저",
    "category": "cleanser",
    "volume": "100ml",
    "sourceProductId": "58",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=58",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=58",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20250901/19ad2e08749a4ffd111b3a8e8981ed28.jpg",
    "count": 16,
    "first": [
      "정제수",
      "글리세린",
      "다이소듐코코암포다이아세테이트",
      "아크릴레이트코폴리머"
    ],
    "last": [
      "헥실렌글라이콜",
      "토코페롤",
      "바쿠치올",
      "카올린"
    ]
  },
  {
    "id": "listed:19d8ba7c12285d5a6a7e97b1",
    "name": "아포테 엑소좀 멜라글루 브라이트닝 크림",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "57",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=57",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=57",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20250901/f6e5fafad7f580bb01bf3d69392e6cbd.jpg",
    "count": 45,
    "first": [
      "정제수",
      "나이아신아마이드",
      "글리세린",
      "프로판다이올"
    ],
    "last": [
      "글루타티온",
      "토코페롤",
      "하이드로제네이티드포스파티딜콜린",
      "포도세포추출물"
    ]
  },
  {
    "id": "listed:cf50c279188e5859fe6e2098",
    "name": "아포테 엑소좀 멜라글루 다크 스팟 앰플",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "56",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=56",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=56",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20250901/f0e917c39506d9bce56819f493862e13.jpg",
    "count": 45,
    "first": [
      "정제수",
      "나이아신아마이드",
      "메틸프로판다이올",
      "글리세린"
    ],
    "last": [
      "하이드로제네이티드포스파티딜콜린",
      "프로판다이올",
      "수크로오스다이스테아레이트",
      "하이드록시프로필사이클로덱스트린"
    ]
  },
  {
    "id": "listed:d3c3cbe1a06c28ec9376b0ed",
    "name": "아포테 엑소좀 안티폴루션 토닝 패드",
    "category": "toner",
    "volume": "170ml",
    "sourceProductId": "55",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=55",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=55",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20250901/3c656506bee9a58513a82415b34ce1b6.jpg",
    "count": 35,
    "first": [
      "정제수",
      "다이프로필렌글라이콜",
      "부틸렌글라이콜",
      "프로판다이올"
    ],
    "last": [
      "하이드록시프로필트라이모늄하이알루로네이트",
      "하이알루로닉애씨드",
      "소듐아세틸레이티드하이알루로네이트",
      "다이소듐이디티에이"
    ]
  },
  {
    "id": "listed:58f73a592bfcb1ab852a5395",
    "name": "아포테 엑소좀 스쿠알 톡스3 앰플",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "44",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=44",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=44",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20251203/d9caa6a68ea050682d20413a42c7df2f.jpg",
    "count": 46,
    "first": [
      "정제수",
      "다이프로필렌글라이콜",
      "부틸렌글라이콜",
      "글리세린"
    ],
    "last": [
      "소듐하이알루로네이트크로스폴리머",
      "포타슘하이알루로네이트",
      "잔탄검",
      "다이소듐이디티에이"
    ]
  },
  {
    "id": "listed:550e659b7334a86d67aaa70d",
    "name": "아포테 펩타이드11 보툴리눔 텐션 업 리페어 크림",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "43",
    "listingUrl": "https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=43",
    "sourceUrl": "https://apothe.kr/product/detail.html?cate_no=24&display_group=1&product_no=43",
    "evidenceUrl": "https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/upload/NNEditor/20260805/60720eea5f84f258e1713b4d50feb452.jpg",
    "count": 37,
    "first": [
      "정제수",
      "글리세린",
      "카프릴릭/카프릭트라이글리세라이드",
      "스쿠알란"
    ],
    "last": [
      "트라이펩타이드-32(1 ppb)",
      "팔미토일테트라펩타이드-7(1 ppb)",
      "다이소듐이디티에이",
      "향료"
    ]
  }
];

test.each(cases)('connects $name official Korean declaration to its existing search ID', (entry) => {
  const product = getRoutineLookupProduct(entry.id);
  expect(product).toMatchObject({
    id: entry.id,
    name: entry.name,
    category: entry.category,
    volume: entry.volume,
    sourceProductId: entry.sourceProductId,
    listingUrl: entry.listingUrl,
    listingOnly: true,
  });
  expect(searchRoutineProducts(product.name, 12, false, [entry.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, checkedAt);
  expect(formula).toMatchObject({
    sourceUrl: entry.sourceUrl,
    evidenceUrl: entry.evidenceUrl,
    volume: entry.volume,
  });
  expect(formula.ingredients).toHaveLength(entry.count);
  expect(formula.ingredients.slice(0, 4)).toEqual(entry.first);
  expect(formula.ingredients.slice(-4)).toEqual(entry.last);
  expect(readOfficialFormula(null, { ...product, volume: '999ml' }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === entry.id)).toBe(false);
});
