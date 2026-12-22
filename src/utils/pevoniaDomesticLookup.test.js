import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:0e788cd7792c2c6408c0b6d3",
    "name": "페보니아 C 콤플렉스 위드 옥시좀",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://pevoniahomecare.com/product/c-%EC%BD%A4%ED%94%8C%EB%A0%89%EC%8A%A4-%EC%9C%84%EB%93%9C-%EC%98%A5%EC%8B%9C%EC%A2%80-30ml/393/category/191/display/1/"
  },
  {
    "id": "listed:93b1d2e0862299868dc42d03",
    "name": "페보니아 RS2 컨센트레이트",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://pevoniahomecare.com/product/rs2-%EC%BB%A8%EC%84%BC%ED%8A%B8%EB%A0%88%EC%9D%B4%ED%8A%B8-30ml/302/category/191/display/1/"
  },
  {
    "id": "listed:b5cbfd9574b1e0fe9b5972ba",
    "name": "페보니아 수딩 프로폴리스 컨센트레이트",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://pevoniahomecare.com/product/%EC%88%98%EB%94%A9-%ED%94%84%EB%A1%9C%ED%8F%B4%EB%A6%AC%EC%8A%A4-%EC%BB%A8%EC%84%BC%ED%8A%B8%EB%A0%88%EC%9D%B4%ED%8A%B8-30ml/25/category/191/display/1/"
  }
];

test.each(listings)("finds and restores the domestic search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(verifiedFormulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
