import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const offers = [
  {
    "id": "listed:e59f398c40c72c4acc28c5e3",
    "name": "피토메르 마린 미스트",
    "brand": "피토메르",
    "brandAlias": "PHYTOMER",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "240",
    "listingUrl": "https://www.phytomerkorea.com/product/%EB%A7%88%EB%A6%B0-%EB%AF%B8%EC%8A%A4%ED%8A%B8-100ml/240/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7cfbe280c727564930d58daa",
    "name": "피토메르 산소 폼 클렌저",
    "brand": "피토메르",
    "brandAlias": "PHYTOMER",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "275",
    "listingUrl": "https://www.phytomerkorea.com/product/%EC%82%B0%EC%86%8C-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80-150ml/275/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:cce746e7ca836089fc19f963",
    "name": "피토메르 올리고포스 세럼 XMF",
    "brand": "피토메르",
    "brandAlias": "PHYTOMER",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "362",
    "listingUrl": "https://www.phytomerkorea.com/product/%EC%98%AC%EB%A6%AC%EA%B3%A0%ED%8F%AC%EC%8A%A4-%EC%84%B8%EB%9F%BC-xmf-30ml/362/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e1b58a4361cf4836c3c4b524",
    "name": "피토메르 XMF 슈프림 크림",
    "brand": "피토메르",
    "brandAlias": "PHYTOMER",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "363",
    "listingUrl": "https://www.phytomerkorea.com/product/xmf-%EC%8A%88%ED%94%84%EB%A6%BC-%ED%81%AC%EB%A6%BC-50ml/363/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(offers)("finds and restores the exact Phytomer Korea offer $id", offer => {
  const product = getRoutineLookupProduct(offer.id);
  expect(product).toMatchObject(offer);
  expect(exactRoutineLookupProducts(offer.name + " " + offer.volume, offer.category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  if (offer.id === "listed:e59f398c40c72c4acc28c5e3") expect(readOfficialFormula(null, product, Date.parse("2026-12-31T18:54:00Z"))).toEqual(publishedFormulas[offer.id]);
  else expect(readOfficialFormula(null, product)).toBeNull();
  const slot = offer.category === "moisturizer" ? "cream" : offer.category;
  expect(getRankedProductCandidates(slot, 30).some(candidate => candidate.id === offer.id)).toBe(false);
});
