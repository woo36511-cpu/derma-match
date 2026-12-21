import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:c961cc1dbbecdf627795aeef",
    "name": "토니모리 그린티 수분 크림",
    "brand": "토니모리",
    "brandAlias": "TONYMOLY",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "TM20250917000151430",
    "listingUrl": "https://tonymoly.com/products/green-tea-moisturizing-cream.do?i_sProductcd=TM20250917000151430",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d5f4582fb7a454fd9419efb3",
    "name": "토니모리 세라마이드 모찌 토너",
    "brand": "토니모리",
    "brandAlias": "TONYMOLY",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "TM20260407000152858",
    "listingUrl": "https://tonymoly.com/products/ceramide-mochi-toner-100ml.do?i_sProductcd=TM20260407000152858",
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
  expect(readOfficialFormula(null, product)).toBe(verifiedFormulas[listing.id]);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
