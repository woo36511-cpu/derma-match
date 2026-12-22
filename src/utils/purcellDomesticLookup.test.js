import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:4df5e795cd3ccdf95b02320d",
    "name": "퍼셀 픽셀바이옴 유산균 요철 장벽 세럼 90% 30ml",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://www.purcell.kr/product/detail.html?cate_no=1&display_group=4&product_no=17"
  },
  {
    "id": "listed:ad6d5b4715ea5ff5b1a6ef00",
    "name": "퍼셀 5% 글루타치온 다크스팟 세럼 30ml",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://www.purcell.kr/product/detail.html?cate_no=1&display_group=4&product_no=174"
  },
  {
    "id": "listed:f9803a812cfa0412f7e4f972",
    "name": "퍼셀 5% 글루타치온 다크스팟 세럼 55ml",
    "category": "serum",
    "volume": "55ml",
    "listingUrl": "https://purcell.kr/product/detail.html?cate_no=95&display_group=1&product_no=262"
  },
  {
    "id": "listed:5062d4a00e4528c5b9f0343a",
    "name": "퍼셀 글루타치온 비타민 부스팅 토너 300ml",
    "category": "toner",
    "volume": "300ml",
    "listingUrl": "https://www.purcell.kr/product/detail.html?cate_no=43&display_group=1&product_no=358"
  },
  {
    "id": "listed:13c3b434a17ca936dd376203",
    "name": "퍼셀 픽셀바이옴 유산균 바이타 토닝 솔루션 150ml",
    "category": "toner",
    "volume": "150ml",
    "listingUrl": "https://www.purcell.kr/product/detail.html?cate_no=43&display_group=1&product_no=360"
  },
  {
    "id": "listed:c3f97edb195c682daf8651c0",
    "name": "퍼셀 82% 하이도즈 펩타이드 포뮬라 앰플 30ml",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://www.purcell.kr/product/detail.html?cate_no=43&display_group=1&product_no=83"
  }
];

test.each(listings)("finds and restores the domestic search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
