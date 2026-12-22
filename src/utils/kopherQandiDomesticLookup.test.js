import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    "id": "listed:f43f0f24c13dc2fd3def5313",
    "name": "코페르 큐리페어 하이드레이팅 클렌징 밀크",
    "brand": "코페르",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "236",
    "listingUrl": "https://kopher.co.kr/product/%ED%81%90%EB%A6%AC%ED%8E%98%EC%96%B4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%ED%8C%85-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%B0%80%ED%81%AC-200ml/236/category/152/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:448902b325999e9466252262",
    "name": "코페르 글로우케어 B3 토너",
    "brand": "코페르",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "203",
    "listingUrl": "https://kopher.co.kr/product/%EA%B8%80%EB%A1%9C%EC%9A%B0%EC%BC%80%EC%96%B4-b3-%ED%86%A0%EB%84%88-200ml/203/category/152/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:a6d543b36c3f02cd26ae2f41",
    "name": "코페르 루미너스 듀이 세럼",
    "brand": "코페르",
    "category": "serum",
    "volume": "29g",
    "sourceProductId": "247",
    "listingUrl": "https://kopher.co.kr/product/%EB%A3%A8%EB%AF%B8%EB%84%88%EC%8A%A4-%EB%93%80%EC%9D%B4-%EC%84%B8%EB%9F%BC-29g/247/category/152/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:af79771b62531b11cf43fa2f",
    "name": "코페르 큐리페어 밸런스 에멀젼",
    "brand": "코페르",
    "category": "moisturizer",
    "volume": "200ml",
    "sourceProductId": "139",
    "listingUrl": "https://kopher.co.kr/product/%ED%81%90%EB%A6%AC%ED%8E%98%EC%96%B4-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%EC%97%90%EB%A9%80%EC%A0%BC-200ml/139/category/152/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e3c7c6b042415eee311c54bf",
    "name": "콴디 럽미 효소 파우더 클렌저",
    "brand": "콴디",
    "category": "cleanser",
    "volume": "50g",
    "sourceProductId": "13",
    "listingUrl": "https://qandi.co.kr/product/%EC%BD%B4%EB%94%94-%EB%9F%BD%EB%AF%B8-%ED%9A%A8%EC%86%8C-%ED%8C%8C%EC%9A%B0%EB%8D%94-%ED%81%B4%EB%A0%8C%EC%A0%80-50g/13/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(cases)("preserves search and routine access without recommendation approval for $id", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
