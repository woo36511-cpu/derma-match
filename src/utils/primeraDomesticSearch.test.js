import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:d6f295ffa5ce24f2e37cee9f",
    "name": "프리메라 마일드 앤 퍼펙트 페이셜 필링",
    "brand": "프리메라",
    "brandAlias": "primera",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "110640000058",
    "listingUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=110640000058&onlineProdSn=21472",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:048ed0992babfe0e057a14ea",
    "name": "프리메라 마일드 앤 퍼펙트 페이셜 필링",
    "brand": "프리메라",
    "brandAlias": "primera",
    "category": "cleanser",
    "volume": "250ml",
    "sourceProductId": "110640000322",
    "listingUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=110640000322&onlineProdSn=24277",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b8d775d74b3d0e24c7d4bc21",
    "name": "프리메라 마일드 앤 퍼펙트 클렌징 오일 투 폼",
    "brand": "프리메라",
    "brandAlias": "primera",
    "category": "cleanser",
    "volume": "300ml",
    "sourceProductId": "110640000855",
    "listingUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=110640000855&onlineProdSn=63011",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formulas[product.id]?.ingredients).toHaveLength(listing.volume === "300ml" ? 28 : 23);
  expect(readOfficialFormula(null, product)?.ingredients).toEqual(formulas[product.id].ingredients);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
