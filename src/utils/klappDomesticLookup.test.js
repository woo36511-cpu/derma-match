import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:2d9e6ae558a2838baac9a014",
    "name": "클랍 클린&액티브 클렌징 로션",
    "brand": "클랍",
    "brandAlias": "KLAPP",
    "category": "cleanser",
    "volume": "250ml",
    "sourceProductId": "129",
    "listingUrl": "https://klappkorea.com/product/%ED%81%B4%EB%9E%8D-%ED%81%B4%EB%A6%B0%EC%95%A1%ED%8B%B0%EB%B8%8C-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%A1%9C%EC%85%98-250ml/129/category/80/display/1/",
    "image": "https://klappkorea.com/web/product/small/202411/469dda101ae197d9565a116bfdc6750a.jpg",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:5b6ec1f79a0bfefcede8c27c",
    "name": "클랍 A 클래식 리바이탈 세럼",
    "brand": "클랍",
    "brandAlias": "KLAPP",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "121",
    "listingUrl": "https://klappkorea.com/product/%ED%81%B4%EB%9E%8D-a-%ED%81%B4%EB%9E%98%EC%8B%9D-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88-%EC%84%B8%EB%9F%BC-30ml/121/category/61/display/1/",
    "image": "https://klappkorea.com/web/product/small/202511/7b2cb04a828c38536cdefdd8321ede0d.png",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3367a49912f1ef037fc9fbf8",
    "name": "클랍 A 클래식 크림",
    "brand": "클랍",
    "brandAlias": "KLAPP",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "122",
    "listingUrl": "https://klappkorea.com/product/%ED%81%B4%EB%9E%8D-a-%ED%81%B4%EB%9E%98%EC%8B%9D-%ED%81%AC%EB%A6%BC-50ml/122/category/61/display/1/",
    "image": "https://klappkorea.com/web/product/small/202606/31a59bfcf2460d4e3a81456631c8c3e7.jpg",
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
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
