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
  },
  {
    "id": "listed:0467732e4ac61a8174b49252",
    "name": "큐어코드 인텐시브 케어 오인트먼트",
    "brand": "큐어코드",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "40",
    "listingUrl": "https://curecode.co.kr/product/03-barrier-%ED%81%90%EC%96%B4%EC%BD%94%EB%93%9C-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-%EC%BC%80%EC%96%B4-%EC%98%A4%EC%9D%B8%ED%8A%B8%EB%A8%BC%ED%8A%B8-50ml-l-%EA%B7%B9%EA%B1%B4%EC%84%B1-l-%EB%AF%BC%EA%B0%90-%ED%94%BC%EB%B6%80%EC%9A%A9-l-%EC%A0%80%EC%9E%90%EA%B7%B9-l-%EA%B3%A0%EB%B3%B4%EC%8A%B5-l-%EB%B3%B4%ED%98%B8%EB%A7%89-%ED%81%AC%EB%A6%BC/40/category/42/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:8c2a8aed0cce6a3ef32b45dc",
    "name": "큐어코드 울트라 수딩 래디언스 젤",
    "brand": "큐어코드",
    "category": "moisturizer",
    "volume": "80ml",
    "sourceProductId": "54",
    "listingUrl": "https://curecode.co.kr/product/04-radiance-%ED%81%90%EC%96%B4%EC%BD%94%EB%93%9C-%EC%9A%B8%ED%8A%B8%EB%9D%BC-%EC%88%98%EB%94%A9-%EB%9E%98%EB%94%94%EC%96%B8%EC%8A%A4-%EC%A0%A4-80ml%E3%85%A3-%EB%AF%BC%EA%B0%90-%ED%94%BC%EB%B6%80%E3%85%A3%EB%89%B4%EB%A1%9C%EB%A7%88%EC%9D%B4%EB%93%9C%E3%85%A3%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C%E3%85%A3%EC%9E%A5%EB%B2%BD-%EA%B0%9C%EC%84%A0%E3%85%A3%EC%A6%89%EA%B0%81-%EC%A7%84%EC%A0%95%E3%85%A3%EC%88%98%EB%B6%84-/54/category/42/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b7a9f5ff58e28a4f68120e9f",
    "name": "큐어코드 인텐시브 캄에이지 오인트먼트",
    "brand": "큐어코드",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "39",
    "listingUrl": "https://curecode.co.kr/product/05-firming-%ED%81%90%EC%96%B4%EC%BD%94%EB%93%9C-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-%EC%BA%84%EC%97%90%EC%9D%B4%EC%A7%80-%EC%98%A4%EC%9D%B8%ED%8A%B8%EB%A8%BC%ED%8A%B8-50ml-l-%EC%A7%91%EC%A4%91-%EC%88%98%EB%B6%84-l-%EC%98%81%EC%96%91-%EC%BC%80%EC%96%B4l-%EB%B3%91%ED%92%80-l-%ED%8C%90%ED%85%8C%EB%86%80-l-%EA%B3%A0%EB%B3%B4%EC%8A%B5-l/39/category/42/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(cases)("preserves new domestic search and routine access without recommendation approval for $id", listing => {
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
