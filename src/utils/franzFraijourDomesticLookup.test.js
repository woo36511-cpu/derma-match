import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:d74dff0a66d38ce9bbf3a338",
    "name": "프란츠 줄기세포배양액 2000앰플 토너",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "738",
    "listingUrl": "https://www.franzskincare.com/product/%EC%A4%84%EA%B8%B0%EC%84%B8%ED%8F%AC%EB%B0%B0%EC%96%91%EC%95%A1-2000%EC%95%B0%ED%94%8C-%ED%86%A0%EB%84%88-150ml/738/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:14cfa7f7ccc430692b6f411f",
    "name": "프란츠 PDRN 엑소좀 부스터 샷",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "965",
    "listingUrl": "https://www.franzskincare.com/product/pdrn-%EC%97%91%EC%86%8C%EC%A2%80-%EB%B6%80%EC%8A%A4%ED%84%B0-%EC%83%B7-30ml/965/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3191805423f4918f76813c1b",
    "name": "프란츠 멜리시카 트러블 컨트롤 토너",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "919",
    "listingUrl": "https://www.franzskincare.com/product/%EB%A9%9C%EB%A6%AC%EC%8B%9C%EC%B9%B4-%ED%8A%B8%EB%9F%AC%EB%B8%94-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%ED%86%A0%EB%84%88-150ml/919/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7eab5bc2346fa0cd75eb38c4",
    "name": "프란츠 멜리시카 트러블 컨트롤 토너",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "toner",
    "volume": "30ml",
    "sourceProductId": "924",
    "listingUrl": "https://www.franzskincare.com/product/%EB%A9%9C%EB%A6%AC%EC%8B%9C%EC%B9%B4-%ED%8A%B8%EB%9F%AC%EB%B8%94-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%ED%86%A0%EB%84%88-30ml/924/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d93fede3883571efdbac4889",
    "name": "프란츠 EGF 인텐시브 볼륨 앰플",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "886",
    "listingUrl": "https://www.franzskincare.com/product/egf-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-%EB%B3%BC%EB%A5%A8-%EC%95%B0%ED%94%8C-50ml/886/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:70624853f0016bd26fd91f34",
    "name": "프란츠 줄기세포배양액 30% 앰플",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "serum",
    "sourceProductId": "402",
    "listingUrl": "https://www.franzskincare.com/product/%ED%94%84%EB%9E%80%EC%B8%A0-%EC%A4%84%EA%B8%B0%EC%84%B8%ED%8F%AC%EB%B0%B0%EC%96%91%EC%95%A1-30-%EC%95%B0%ED%94%8C/402/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:723be5cc70b3e33271cf6e1d",
    "name": "프란츠 줄기세포배양액 10% 앰플",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "serum",
    "sourceProductId": "16",
    "listingUrl": "https://www.franzskincare.com/product/%ED%94%84%EB%9E%80%EC%B8%A0-%EC%A4%84%EA%B8%B0%EC%84%B8%ED%8F%AC%EB%B0%B0%EC%96%91%EC%95%A1-10-%EC%95%B0%ED%94%8C/16/category/365/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ce642fff3f251d21694e96fa",
    "name": "프란츠 EGF 인텐시브 볼륨 크림",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "moisturizer",
    "volume": "30ml",
    "sourceProductId": "955",
    "listingUrl": "https://www.franzskincare.com/product/%ED%94%84%EB%9E%80%EC%B8%A0-egf-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-%EB%B3%BC%EB%A5%A8-%ED%81%AC%EB%A6%BC-30ml/955/category/367/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:eb81216b151410ff5c7af7e7",
    "name": "프레쥬 바이옴 5-락토 트리트먼트 앰플",
    "brand": "프레쥬",
    "brandAlias": "FRAIJOUR",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "127",
    "listingUrl": "https://fraijour.co.kr/product/%ED%94%84%EB%A0%88%EC%A5%AC-%EB%B0%94%EC%9D%B4%EC%98%B4-5-%EB%9D%BD%ED%86%A0-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%EC%95%B0%ED%94%8C-50ml/127/category/67/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:4719a03ba347bca33b7964f6",
    "name": "프레쥬 나드 피디알엔 젠틀 스무디 폼",
    "brand": "프레쥬",
    "brandAlias": "FRAIJOUR",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "223",
    "listingUrl": "https://fraijour.co.kr/product/%ED%94%84%EB%A0%88%EC%A5%AC-%EB%82%98%EB%93%9C-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EC%A0%A0%ED%8B%80-%EC%8A%A4%EB%AC%B4%EB%94%94-%ED%8F%BC-150ml/223/category/67/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

const verifiedIds = new Set([
  "listed:3191805423f4918f76813c1b",
  "listed:14cfa7f7ccc430692b6f411f",
  "listed:ce642fff3f251d21694e96fa"
]);
const unverifiedListings = listings.filter(listing => !verifiedIds.has(listing.id));

test.each(listings)("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});

test.each(unverifiedListings)("keeps unverified listing $id without an active formula", listing => {
  expect(formulas[listing.id]).toBeUndefined();
  expect(readOfficialFormula(null, getRoutineLookupProduct(listing.id))).toBeNull();
});
