import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:7731c78578ddfa83e32f0a1e",
    "formulaId": "lookup:paparecipe:1117",
    "name": "파파레서피 노블 랏 리프팅 앰플",
    "category": "serum",
    "volume": "30ml",
    "listingUrl": "https://paparecipe.com/product/%EB%85%B8%EB%B8%94-%EB%9E%8F-%EB%A6%AC%ED%94%84%ED%8C%85-%EC%95%B0%ED%94%8C-30ml/1117/category/292/display/1/"
  },
  {
    "id": "listed:3ef3fb9090c48e210873e669",
    "formulaId": "lookup:paparecipe:1916",
    "name": "파파레서피 봄비 허니 딥 모이스트 휩 효소 파우더 클렌저",
    "category": "cleanser",
    "volume": "50g",
    "listingUrl": "https://paparecipe.com/product/%EB%B4%84%EB%B9%84-%ED%97%88%EB%8B%88-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%ED%8A%B8-%ED%9C%A9-%ED%9A%A8%EC%86%8C-%ED%8C%8C%EC%9A%B0%EB%8D%94-%ED%81%B4%EB%A0%8C%EC%A0%80-50g/1916/category/282/display/1/"
  },
  {
    "id": "listed:c96679e67c450b6780892cdf",
    "name": "파파레서피 티트리 컨트롤 에멀전",
    "category": "moisturizer",
    "volume": "150ml",
    "listingUrl": "https://paparecipe.com/product/%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EC%97%90%EB%A9%80%EC%A0%84-150ml/33/category/282/display/1/"
  },
  {
    "id": "listed:109564ddacdfb57c6d64f2d0",
    "name": "파파레서피 가지 클리어링 에멀전",
    "category": "moisturizer",
    "volume": "150ml",
    "listingUrl": "https://paparecipe.com/product/%EA%B0%80%EC%A7%80-%ED%81%B4%EB%A6%AC%EC%96%B4%EB%A7%81-%EC%97%90%EB%A9%80%EC%A0%84-150ml/539/category/298/display/1/"
  },
  {
    "id": "listed:cfdfb01ac0facc3602d555a1",
    "name": "파파레서피 노블 랏 엑소좀 퍼밍 에센스 토너",
    "category": "toner",
    "volume": "150ml",
    "listingUrl": "https://paparecipe.com/product/%EB%85%B8%EB%B8%94-%EB%9E%8F-%EC%97%91%EC%86%8C%EC%A2%80-%ED%8D%BC%EB%B0%8D-%EC%97%90%EC%84%BC%EC%8A%A4-%ED%86%A0%EB%84%88-150ml/1933/category/305/display/1/"
  }
];

test.each(listings)("finds and restores the domestic search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const { formulaId, ...expectedListing } = listing;
  expect(product).toMatchObject(expectedListing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[formulaId ?? product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
