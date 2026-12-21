import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "키노닉스 히비스커스 오일 클렌징패드",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "cleanser",
    "volume": "70매",
    "sourceProductId": "313",
    "listingUrl": "https://www.keenoniks.co.kr/product/%ED%9E%88%EB%B9%84%EC%8A%A4%EC%BB%A4%EC%8A%A4-%EC%98%A4%EC%9D%BC-%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8C%A8%EB%93%9C-70%EB%A7%A4/313/category/54/display/1/",
    "id": "listed:1f342664fc6d81b2cac81d67",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "키노닉스 모링가 원스텝 클렌징 패드",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "cleanser",
    "volume": "70매",
    "sourceProductId": "160",
    "listingUrl": "https://www.keenoniks.co.kr/product/%EB%AA%A8%EB%A7%81%EA%B0%80-%EC%9B%90%EC%8A%A4%ED%85%9D-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8C%A8%EB%93%9C70%EB%A7%A4/160/category/54/display/1/",
    "id": "listed:a130c649d83bccec49f4475f",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "키노닉스 양배추 각질 진정 패드",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "toner",
    "volume": "70매",
    "sourceProductId": "11",
    "listingUrl": "https://www.keenoniks.co.kr/product/%EC%96%91%EB%B0%B0%EC%B6%94-%EA%B0%81%EC%A7%88-%EC%A7%84%EC%A0%95-%ED%8C%A8%EB%93%9C-70%EB%A7%A4/11/category/93/display/1/",
    "id": "listed:160019cd8da02d0e319b5f8a",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "키노닉스 아줄렌 수분 밀착 패드",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "toner",
    "volume": "80매",
    "sourceProductId": "131",
    "listingUrl": "https://www.keenoniks.co.kr/product/%EC%95%84%EC%A4%84%EB%A0%8C-%EC%88%98%EB%B6%84-%EB%B0%80%EC%B0%A9-%ED%8C%A8%EB%93%9C-80%EB%A7%A4/131/category/93/display/1/",
    "id": "listed:a26b7e2dc29b6dd836519163",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "키노닉스 세라마이드 오로라 듀이 토너",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "toner",
    "volume": "300ml",
    "sourceProductId": "275",
    "listingUrl": "https://www.keenoniks.co.kr/product/%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%EC%98%A4%EB%A1%9C%EB%9D%BC-%EB%93%80%EC%9D%B4-%ED%86%A0%EB%84%88-300ml/275/category/101/display/1/",
    "id": "listed:d4bb929a27ba62e8dbb351b2",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "키노닉스 비타 씨 브라이트닝 세럼",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "272",
    "listingUrl": "https://www.keenoniks.co.kr/product/%EB%B9%84%ED%83%80-%EC%94%A8-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%84%B8%EB%9F%BC-30ml/272/category/65/display/1/",
    "id": "listed:bddf9350b32fdfaf7dddf6e9",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "키노닉스 양배추 진정 수딩 크림",
    "brand": "키노닉스",
    "brandAlias": "Keenoniks",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "170",
    "listingUrl": "https://www.keenoniks.co.kr/product/%EC%96%91%EB%B0%B0%EC%B6%94-%EC%A7%84%EC%A0%95-%EC%88%98%EB%94%A9-%ED%81%AC%EB%A6%BC-60ml/170/category/24/display/1/",
    "id": "listed:2f9cf3d9079afbbe05a5eb11",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("preserves $name search and routine access without recommendation approval", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
