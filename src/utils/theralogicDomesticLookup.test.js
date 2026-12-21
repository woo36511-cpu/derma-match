import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "테라로직 마데셀 더마 리페어 B5 버블폼 클렌저",
    "brand": "테라로직",
    "brandAlias": "Theralogic",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "143",
    "listingUrl": "https://www.theralogic.co.kr/product/%EB%A7%88%EB%8D%B0%EC%85%80-%EB%8D%94%EB%A7%88-%EB%A6%AC%ED%8E%98%EC%96%B4-b5-%EB%B2%84%EB%B8%94%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/143/category/95/display/1/",
    "id": "listed:3822c14d018dea06fb52b891",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "테라로직 펜타마이드 리얼 브라이트닝 10C 클렌징폼",
    "brand": "테라로직",
    "brandAlias": "Theralogic",
    "category": "cleanser",
    "volume": "100ml",
    "sourceProductId": "357",
    "listingUrl": "https://www.theralogic.co.kr/product/%ED%95%9C%EC%A0%95%EC%88%98%EB%9F%89-7900%EC%9B%90-%ED%8E%9C%ED%83%80%EB%A7%88%EC%9D%B4%EB%93%9C-%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC/357/",
    "id": "listed:60f0c1149d11dfdffa73286b",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "테라로직 히알시카 토탈 모이스처 10D 토너",
    "brand": "테라로직",
    "brandAlias": "Theralogic",
    "category": "toner",
    "volume": "500ml",
    "sourceProductId": "184",
    "listingUrl": "https://www.theralogic.co.kr/product/%ED%9E%88%EC%95%8C%EC%8B%9C%EC%B9%B4-%ED%86%A0%ED%83%88-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-10d-%ED%86%A0%EB%84%88/184/category/95/display/1/",
    "id": "listed:f92be308990d0679829b53cb",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "name": "테라로직 피토세라 프로 안티옥시던트 10X 토너",
    "brand": "테라로직",
    "brandAlias": "Theralogic",
    "category": "toner",
    "volume": "280ml",
    "sourceProductId": "202",
    "listingUrl": "https://www.theralogic.co.kr/product/%ED%85%8C%EB%9D%BC%EB%A1%9C%EC%A7%81-%ED%94%BC%ED%86%A0%EC%84%B8%EB%9D%BC-%ED%94%84%EB%A1%9C-%EC%95%88%ED%8B%B0%EC%98%A5%EC%8B%9C%EB%8D%98%ED%8A%B8-10x-%ED%86%A0%EB%84%88/202/category/95/display/1/",
    "id": "listed:a6754ad55c054172c1273d5c",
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
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[listing.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
