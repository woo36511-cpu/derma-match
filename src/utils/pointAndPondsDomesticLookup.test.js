import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:129653b5e1d45a5d9aeeebdd",
    "name": "포인트앤 비타 로즈 멀티 클렌징패드",
    "brand": "포인트앤",
    "brandAlias": "Point&",
    "category": "cleanser",
    "volume": "60매",
    "sourceProductId": "A000000236995",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000236995",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:6346519cf37ae31f5be4fe7f",
    "name": "포인트앤 딥 클린 올킬 클렌징티슈",
    "brand": "포인트앤",
    "brandAlias": "Point&",
    "category": "cleanser",
    "volume": "100매",
    "sourceProductId": "A000000213922",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000213922",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2b443a85e73e53930d01f3ed",
    "name": "폰즈 클리어 스파 마일드 리무빙 클렌징 티슈",
    "brand": "폰즈",
    "brandAlias": "Pond's",
    "category": "cleanser",
    "volume": "100매",
    "sourceProductId": "A000000257814",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000257814",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:94592bdd36bfa905a1407428",
    "name": "포인트앤 소이클렌징 밀크",
    "brand": "포인트앤",
    "brandAlias": "Point&",
    "category": "cleanser",
    "volume": "230ml",
    "sourceProductId": "1000449096648",
    "listingUrl": "https://www.ssg.com/item/itemView.ssg?itemId=1000449096648",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = listing.name + " " + listing.volume;
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, "cleanser")).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["cleanser"]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
