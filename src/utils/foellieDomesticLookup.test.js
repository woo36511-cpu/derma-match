import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:7590726136d44e3bc17aa591",
    "name": "포엘리에 옴므 퍼펙트 올인원 로션",
    "category": "moisturizer",
    "volume": "150ml",
    "listingUrl": "https://www.foellie.com/product/%ED%8F%AC%EC%97%98%EB%A6%AC%EC%97%90-%EC%98%B4%EB%AF%80-%ED%8D%BC%ED%8E%99%ED%8A%B8-%EC%98%AC%EC%9D%B8%EC%9B%90-%EB%A1%9C%EC%85%98-150ml/202/category/133/display/1/"
  },
  {
    "id": "listed:d48652ce6332dda422ecb20b",
    "name": "포엘리에 애플씨드 포어 딥클렌징 오일투폼",
    "category": "cleanser",
    "volume": "200ml",
    "listingUrl": "https://foellie.com/product/%ED%8F%AC%EC%97%98%EB%A6%AC%EC%97%90-%EC%95%A0%ED%94%8C%EC%94%A8%EB%93%9C-%ED%8F%AC%EC%96%B4-%EB%94%A5%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC%ED%88%AC%ED%8F%BC-200ml/268/category/151/display/1/"
  },
  {
    "id": "listed:49ef3fc921794b2e8ead7628",
    "name": "포엘리에 옴므 올인원 퍼펙트 수분 토너패드",
    "category": "toner",
    "volume": "60매",
    "listingUrl": "https://www.foellie.com/product/event-%ED%8F%AC%EC%97%98%EB%A6%AC%EC%97%90-%EC%98%B4%EB%AF%80-%EC%98%AC%EC%9D%B8%EC%9B%90-%ED%8D%BC%ED%8E%99%ED%8A%B8-%EC%88%98%EB%B6%84-%ED%86%A0%EB%84%88%ED%8C%A8%EB%93%9C-60%EB%A7%A4/315/category/133/display/1/"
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
