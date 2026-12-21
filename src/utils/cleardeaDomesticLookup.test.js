import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:2d950f60d6c76dbd37556b12",
    "name": "클리어디어 히아줄렌 카밍 토너",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "570",
    "listingUrl": "https://cleardea.com/product/%ED%9E%88%EC%95%84%EC%A4%84%EB%A0%8C-%EC%B9%B4%EB%B0%8D-%ED%86%A0%EB%84%88-200ml/570/category/165/display/1/",
    "brand": "클리어디어",
    "brandAlias": "ClearDea",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:54deccbe9153c60318be74d8",
    "name": "클리어디어 히아줄렌 블레미쉬 로션",
    "category": "moisturizer",
    "volume": "150ml",
    "sourceProductId": "603",
    "listingUrl": "https://cleardea.com/product/%ED%9E%88%EC%95%84%EC%A4%84%EB%A0%8C-%EB%B8%94%EB%A0%88%EB%AF%B8%EC%89%AC-%EB%A1%9C%EC%85%98-150ml/603/category/165/display/1/",
    "brand": "클리어디어",
    "brandAlias": "ClearDea",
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
