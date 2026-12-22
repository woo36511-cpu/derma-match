import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:258e38a02f62985bcd5f86b4",
    "name": "파넬 판테놀 어성초 카밍 젤 클렌저",
    "category": "cleanser"
  },
  {
    "id": "listed:4b1a6a657e698be2fa64c98a",
    "name": "파넬 스쿠알란 20.04 미네랄 워터 모이스처 세럼",
    "category": "serum"
  },
  {
    "id": "listed:cfb1cd7fa44ccec51e8f5546",
    "name": "파넬 시카마누 수딩 클리어 토너",
    "category": "toner"
  },
  {
    "id": "listed:0772e12d980aa8aa1b21ba2f",
    "name": "파넬 스쿠알란 미네랄 워터 수분 캡슐토너",
    "category": "toner"
  }
];

test.each(listings)("finds and restores the saved search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
