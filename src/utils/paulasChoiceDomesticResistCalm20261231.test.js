import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedOffers = [
  {
    "id": "listed:a79a87d840fa03eba99a6073",
    "name": "폴라초이스 리지스트 슈퍼 안티옥시던트 세럼",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "764",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/764.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1f5f4c1dfe1b43d1a9f4df5e",
    "name": "폴라초이스 리지스트 베리어 리페어 장벽 크림",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "2240",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/2240.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7ba65e5973275463bb77dc0a",
    "name": "폴라초이스 캄 울트라-젠틀 진정 클렌저",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "cleanser",
    "volume": "198ml",
    "sourceProductId": "919-9190",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/919-9190.html",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(reviewedOffers)("searches and restores exact domestic offer $id", offer => {
  const product = getRoutineLookupProduct(offer.id);
  expect(product).toMatchObject(offer);
  expect(exactRoutineLookupProducts(offer.name + " " + offer.volume, offer.category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-31T22:42:49Z"))).toEqual(publishedFormulas[offer.id]);
  const slot = offer.category === "moisturizer" ? "cream" : offer.category;
  expect(getRankedProductCandidates(slot, 30).some(candidate => candidate.id === offer.id)).toBe(false);
});
