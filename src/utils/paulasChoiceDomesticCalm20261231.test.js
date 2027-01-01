import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedOffers = [
  {
    "id": "listed:77aca3f5dcd4c3b580e24c8b",
    "name": "폴라초이스 캄 진정 모이스처라이저-중건성",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "925",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/925.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:76fe4d590a9e8e6eb61f5f60",
    "name": "폴라초이스 캄 진정 모이스처라이저-지복합성",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "922",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/922.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:372740c483915226c81fc5f2",
    "name": "폴라초이스 캄 리페어링 진정 세럼",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "372",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/372.html",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(reviewedOffers)("searches and restores distinct domestic CALM offer $id", offer => {
  const product = getRoutineLookupProduct(offer.id);
  expect(product).toMatchObject(offer);
  expect(exactRoutineLookupProducts(offer.name + " " + offer.volume, offer.category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-31T21:50:36Z"))).toEqual(publishedFormulas[offer.id]);
  const slot = offer.category === "moisturizer" ? "cream" : offer.category;
  expect(getRankedProductCandidates(slot, 30).some(candidate => candidate.id === offer.id)).toBe(false);
});
test("keeps both CALM moisturizer versions distinct", () => {
  const [dry, oily] = reviewedOffers;
  expect(getRoutineLookupProduct(dry.id)).not.toBe(getRoutineLookupProduct(oily.id));
  expect(exactRoutineLookupProducts(dry.name + " " + dry.volume, dry.category)).not.toContain(getRoutineLookupProduct(oily.id));
  expect(exactRoutineLookupProducts(oily.name + " " + oily.volume, oily.category)).not.toContain(getRoutineLookupProduct(dry.id));
});
