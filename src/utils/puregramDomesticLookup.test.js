import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:460799e547ab29df8bf82506",
    "name": "퓨어그램 저분자 하이드라 히알루론산 세럼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "20",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%A0%80%EB%B6%84%EC%9E%90-%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%EC%84%B8%EB%9F%BC-50ml/20/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:10ea31f358450927e1a77236",
    "name": "퓨어그램 시카 포어 컨트롤 세럼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "38",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%8B%9C%EC%B9%B4-%ED%8F%AC%EC%96%B4-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EC%84%B8%EB%9F%BC-50ml-%EB%AA%A8%EA%B3%B5-%EC%A7%84%EC%A0%95/38/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:93fd8990cb26fb077f8b8a1c",
    "name": "퓨어그램 시카 포어 컨트롤 세럼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "39",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%8B%9C%EC%B9%B4-%ED%8F%AC%EC%96%B4-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EC%84%B8%EB%9F%BC-30ml-%EB%AA%A8%EA%B3%B5-%EC%A7%84%EC%A0%95/39/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:56a67a757c8dc77c06166274",
    "name": "퓨어그램 화이트닝 잡티기미 스팟 세럼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "40",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%ED%99%94%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%9E%A1%ED%8B%B0%EA%B8%B0%EB%AF%B8-%EC%8A%A4%ED%8C%9F-%EC%84%B8%EB%9F%BC-30ml/40/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:6a3b02024d865f8e56d07adf",
    "name": "퓨어그램 화이트닝 잡티기미 스팟 세럼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "41",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%ED%99%94%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%9E%A1%ED%8B%B0%EA%B8%B0%EB%AF%B8-%EC%8A%A4%ED%8C%9F-%EC%84%B8%EB%9F%BC-50ml/41/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2b781f891d77f2da384d7954",
    "name": "퓨어그램 브라이트닝 비타씨 스팟케어 크림",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "moisturizer",
    "volume": "15ml",
    "sourceProductId": "42",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EB%B9%84%ED%83%80%EC%94%A8-%EC%8A%A4%ED%8C%9F%EC%BC%80%EC%96%B4-%ED%81%AC%EB%A6%BC-15ml/42/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:5c5453ceea85219f6c35e8a4",
    "name": "퓨어그램 리포좀 레티날 A 부스터",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "15ml",
    "sourceProductId": "68",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%A6%AC%ED%8F%AC%EC%A2%80-%EB%A0%88%ED%8B%B0%EB%82%A0-a-%EB%B6%80%EC%8A%A4%ED%84%B0-15ml-%EB%A0%88%ED%8B%B0%EB%86%80-%EC%A3%BC%EB%A6%84-%ED%83%84%EB%A0%A5-%EB%AA%A8%EA%B3%B5%EC%BC%80%EC%96%B4/68/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ea7cb3d0e83c95f0ffd001a5",
    "name": "퓨어그램 비건 인삼 PDRN 베리어 크림",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "69",
    "listingUrl": "https://www.puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%B9%84%EA%B1%B4-%EC%9D%B8%EC%82%BC-pdrn-%EB%B2%A0%EB%A6%AC%EC%96%B4-%ED%81%AC%EB%A6%BC-50ml-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%A6%AC%ED%8E%98%EC%96%B4-%EA%B4%91%EC%B1%84-%ED%83%84%EB%A0%A5-%EB%B3%B4%EC%8A%B5/69/category/1/display/3/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d73f74a0e58f998da921806b",
    "name": "퓨어그램 오리진 롱 니들샷 700앰플",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "20ml",
    "sourceProductId": "70",
    "listingUrl": "https://puregram.com/product/new-%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%98%A4%EB%A6%AC%EC%A7%84-%EB%A1%B1-%EB%8B%88%EB%93%A4%EC%83%B7-700%EC%95%B0%ED%94%8C-20ml/70/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:61ad5d38e4595ce177fb0939",
    "name": "퓨어그램 오리진 롱 니들샷 1000앰플",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "20ml",
    "sourceProductId": "71",
    "listingUrl": "https://puregram.com/product/new-%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%98%A4%EB%A6%AC%EC%A7%84-%EB%A1%B1-%EB%8B%88%EB%93%A4%EC%83%B7-1000%EC%95%B0%ED%94%8C-20ml/71/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1135545d9e93581887047403",
    "name": "퓨어그램 비건 인삼 PDRN 니들샷",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "73",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%B9%84%EA%B1%B4-%EC%9D%B8%EC%82%BC-pdrn-%EB%8B%88%EB%93%A4%EC%83%B7-30ml-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%A6%AC%ED%8E%98%EC%96%B4-%EA%B4%91%EC%B1%84-%ED%83%84%EB%A0%A5-%EB%B3%B4%EC%8A%B5/73/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:9222de996d32911c03b0a111",
    "name": "퓨어그램 라이스 모이스처 릴리프 클렌징 밀크",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "76",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%EB%A6%B4%EB%A6%AC%ED%94%84-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%B0%80%ED%81%AC-200ml/76/category/70/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0a5f9c030bfbdae63a6eb9ff",
    "name": "퓨어그램 모공이별 딥클렌징폼 제주 그린티 저자극 휘핑폼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "79",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%AA%A8%EA%B3%B5%EC%9D%B4%EB%B3%84-%EB%94%A5%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC-%EC%A0%9C%EC%A3%BC-%EA%B7%B8%EB%A6%B0%ED%8B%B0-%EC%A0%80%EC%9E%90%EA%B7%B9-%ED%9C%98%ED%95%91%ED%8F%BC-200ml/79/category/68/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:519a5631af7d6d1e278de5dc",
    "name": "퓨어그램 브라이트닝 비타씨 스팟케어 크림",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "moisturizer",
    "volume": "30ml",
    "sourceProductId": "80",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EB%B9%84%ED%83%80%EC%94%A8-%EC%8A%A4%ED%8C%9F%EC%BC%80%EC%96%B4-%ED%81%AC%EB%A6%BC-30ml/80/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b5abe024735dff2a7945c9f8",
    "name": "퓨어그램 수분촉촉 하이드라 히알루론산 딥 클렌징폼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "77",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%88%98%EB%B6%84%EC%B4%89%EC%B4%89-%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%EB%94%A5-%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC-120ml/77/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:903faa2bed9e9bd83c0aede8",
    "name": "퓨어그램 촉촉탱탱 비건 콜라겐 퍼밍 딥 클렌징폼",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "75",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%B4%89%EC%B4%89%ED%83%B1%ED%83%B1-%EB%B9%84%EA%B1%B4-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%8D%BC%EB%B0%8D-%EB%94%A5-%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC-120ml/75/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings.filter(listing => listing.id !== "listed:9222de996d32911c03b0a111"))("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});


test("keeps the reviewed Puregram 76 search listing and exact 60-ingredient declaration", () => {
  const listing = listings.find(entry => entry.id === "listed:9222de996d32911c03b0a111");
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formulas[product.id].ingredients).toHaveLength(60);
  expect(readOfficialFormula(null, product).ingredients).toEqual(formulas[product.id].ingredients);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
