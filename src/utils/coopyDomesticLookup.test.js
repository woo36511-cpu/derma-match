import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    "id": "listed:648c05850cffb62ba83be7b8",
    "name": "쿠피 비타민 B9 퓨어 클렌징 워터",
    "brand": "쿠피",
    "category": "cleanser",
    "volume": "400ml",
    "sourceProductId": "67",
    "listingUrl": "https://coopy.co.kr/product/%EC%BF%A0%ED%94%BC-%EB%B9%84%ED%83%80%EB%AF%BC-b9-%ED%93%A8%EC%96%B4-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%9B%8C%ED%84%B0-400ml/67/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:30def96123a121a749d8a3d3",
    "name": "쿠피 PDRN 연어 앰플 토너",
    "brand": "쿠피",
    "category": "toner",
    "volume": "300ml",
    "sourceProductId": "25",
    "listingUrl": "https://coopy.co.kr/product/pdrn-%EC%97%B0%EC%96%B4-%EC%95%B0%ED%94%8C-%ED%86%A0%EB%84%88-300ml/25/category/44/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0363c50935fa33b328c76b8d",
    "name": "쿠피 PDRN 연어 10 앰플",
    "brand": "쿠피",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "96",
    "listingUrl": "https://coopy.co.kr/product/pdrn-%EC%97%B0%EC%96%B4-10-%EC%95%B0%ED%94%8C-30ml/96/category/45/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:aab5aedd4eca32138094042d",
    "name": "쿠피 아줄렌 크림",
    "brand": "쿠피",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "91",
    "listingUrl": "https://coopy.co.kr/product/%EC%95%84%EC%A4%84%EB%A0%8C-%ED%81%AC%EB%A6%BC-50ml/91/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(cases)("preserves COOPY search and routine access without recommendation approval for $id", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
