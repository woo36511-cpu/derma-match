import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const fullSizeOffers = [
  {
    "id": "listed:7f40f00a8658146cec90831a",
    "name": "폴라초이스 프로콜라겐 펩타이드 수분 플럼핑 크림",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "1510-1510",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/1510-1510.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:adc0319db96345978d96be8b",
    "name": "폴라초이스 스킨 발란싱 모이스처 젤",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "340-3400",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/340-3400.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:6f2763773eb3d933255ed3d0",
    "name": "폴라초이스 클리어 오일-프리 수분 로션",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "380-3800",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/380-3800.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d1dd1f9dc0b488f1c4eaca61",
    "name": "폴라초이스 리지스트 인텐시브 크림",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "781-7810",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/781-7810.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:12597ebfb39bbde23df2ac81",
    "name": "폴라초이스 리지스트 에이징 클리어 로션",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "769-7691",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/769-7691.html",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(fullSizeOffers)("searches and restores the exact domestic moisturizer $id", offer => {
  const product = getRoutineLookupProduct(offer.id);
  expect(product).toMatchObject(offer);
  expect(exactRoutineLookupProducts(offer.name + " " + offer.volume, "moisturizer")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-31T23:45:50Z"))).toEqual(publishedFormulas[offer.id]);
  expect(getRankedProductCandidates("cream", 30).some(candidate => candidate.id === offer.id)).toBe(false);
});
