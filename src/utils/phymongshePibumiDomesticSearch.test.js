import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:5907dbd77f3cfe7dcc4c0d6f",
    "name": "피몽쉐 내추럴 폼 워시",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "1629",
    "listingUrl": "https://www.phymongshe.co.kr/product/20-%EB%82%B4%EC%B6%94%EB%9F%B4-%ED%8F%BC-%EC%9B%8C%EC%8B%9C-200ml/1629/category/260/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:90b64a6b40778f8ed98ab423",
    "name": "피몽쉐 센시티브 밸런싱 클렌징 세럼",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "cleanser",
    "volume": "50ml",
    "sourceProductId": "1625",
    "listingUrl": "https://www.phymongshe.co.kr/product/20-%EC%84%BC%EC%8B%9C%ED%8B%B0%EB%B8%8C-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%84%B8%EB%9F%BC-50ml%EC%9A%94%EC%B2%A0%ED%8C%A8%EB%93%9C-4%EB%A7%A4-%EC%A6%9D%EC%A0%95/1625/category/42/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:52ce5a541f63c5876d650cc3",
    "name": "피몽쉐 순수 비타민 C 23.5% 바이탈 엘릭서",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "serum",
    "volume": "25g",
    "sourceProductId": "1464",
    "listingUrl": "https://www.phymongshe.co.kr/product/%EC%88%9C%EC%88%98-%EB%B9%84%ED%83%80%EB%AF%BC-c-235-%EB%B0%94%EC%9D%B4%ED%83%88-%EC%97%98%EB%A6%AD%EC%84%9C-25g/1464/category/1/display/24/?icid=MAIN.product_listmain_23",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:477cf58d2ccb29bbbe7ccf0e",
    "name": "피몽쉐 순수 비타민 C 23.5% 바이탈 엘릭서",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "serum",
    "volume": "8g",
    "sourceProductId": "1637",
    "listingUrl": "https://www.phymongshe.co.kr/product/20-%EC%88%9C%EC%88%98-%EB%B9%84%ED%83%80%EB%AF%BC-c-235-%EB%B0%94%EC%9D%B4%ED%83%88-%EC%97%98%EB%A6%AD%EC%84%9C-8g/1637/category/181/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b27c2cb1153503caf8be7048",
    "name": "피몽쉐 더 퍼스트 하이드로 엘릭서",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "1619",
    "listingUrl": "https://www.phymongshe.co.kr/product/%ED%99%80%EB%A6%AC%EB%8D%B0%EC%9D%B4-%EC%84%B8%EC%9D%BC%EB%8D%94-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EC%97%98%EB%A6%AD%EC%84%9C-30ml-1228%EC%9B%94-%EC%98%88%EC%95%BD-%EB%B0%B0%EC%86%A1/1619/category/181/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3e0917474de60fe72ab46812",
    "name": "피몽쉐 더 퍼스트 하이드로 엘릭서",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "serum",
    "volume": "8ml",
    "sourceProductId": "1638",
    "listingUrl": "https://www.phymongshe.co.kr/product/20-%EB%8D%94-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EC%97%98%EB%A6%AD%EC%84%9C-8ml/1638/category/181/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e5194f8ade0337eaa5c163dd",
    "name": "피몽쉐 하이드로 피에이치 밸런스 젤",
    "brand": "피몽쉐",
    "brandAlias": "phymongshe",
    "category": "moisturizer",
    "volume": "500ml",
    "sourceProductId": "1636",
    "listingUrl": "https://www.phymongshe.co.kr/product/20-new-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%ED%94%BC%EC%97%90%EC%9D%B4%EC%B9%98-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%EC%A0%A4-500ml/1636/category/336/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:37be17d436348b567a5f4594",
    "name": "피부미 포어클린 블랙헤드 제로 라하 딥클렌징 오일",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "cleanser",
    "volume": "300ml",
    "sourceProductId": "129",
    "listingUrl": "https://pibumi.co.kr/product/%ED%8F%AC%EC%96%B4%ED%81%B4%EB%A6%B0-%EB%B8%94%EB%9E%99%ED%97%A4%EB%93%9C-%EC%A0%9C%EB%A1%9C-%EB%9D%BC%ED%95%98-%EB%94%A5%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-300ml/129/category/132/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ab0ebef734bd7d19410dff06",
    "name": "피부미 포어클린 모공 제로 라하 토너",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "toner",
    "volume": "300ml",
    "sourceProductId": "229",
    "listingUrl": "https://pibumi.co.kr/product/%ED%8F%AC%EC%96%B4%ED%81%B4%EB%A6%B0-%EB%AA%A8%EA%B3%B5-%EC%A0%9C%EB%A1%9C-%EB%9D%BC%ED%95%98-%ED%86%A0%EB%84%88-300ml/229/category/82/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0ea94f6c1d6576b96eeb2a74",
    "name": "피부미 포어클린 모공제로 라하 앰플",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "123",
    "listingUrl": "https://pibumi.co.kr/product/%ED%8F%AC%EC%96%B4%ED%81%B4%EB%A6%B0-%EB%AA%A8%EA%B3%B5%EC%A0%9C%EB%A1%9C-%EB%9D%BC%ED%95%98-%EC%95%B0%ED%94%8C-50ml/123/category/82/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:52f3efbd5bffa4ce99cda606",
    "name": "피부미 센텔루션 시카 크림",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "11",
    "listingUrl": "https://pibumi.co.kr/product/%EC%84%BC%ED%85%94%EB%A3%A8%EC%85%98-%EC%8B%9C%EC%B9%B4-%ED%81%AC%EB%A6%BC-50ml/11/category/82/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7689c1b024c6291d75faf3db",
    "name": "피부미 센텔루션 나노시카 카밍크림",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "moisturizer",
    "volume": "70ml",
    "sourceProductId": "186",
    "listingUrl": "https://pibumi.co.kr/product/%EC%84%BC%ED%85%94%EB%A3%A8%EC%85%98-%EB%82%98%EB%85%B8%EC%8B%9C%EC%B9%B4-%EC%B9%B4%EB%B0%8D%ED%81%AC%EB%A6%BC-70ml/186/category/82/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:eae6b5ffdd29639851f52fd6",
    "name": "피부미 센텔루션 나노시카 모이스처(수분)크림",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "187",
    "listingUrl": "https://pibumi.co.kr/product/%EC%84%BC%ED%85%94%EB%A3%A8%EC%85%98-%EB%82%98%EB%85%B8%EC%8B%9C%EC%B9%B4-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-100ml/187/category/82/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

const reviewed = new Map([["listed:5907dbd77f3cfe7dcc4c0d6f",20],["listed:477cf58d2ccb29bbbe7ccf0e",31],["listed:b27c2cb1153503caf8be7048",46],["listed:3e0917474de60fe72ab46812",46],["listed:e5194f8ade0337eaa5c163dd",27]]);
const verifiedListings = listings.filter(listing => reviewed.has(listing.id));
const unverifiedListings = listings.filter(listing => !reviewed.has(listing.id));

test.each(listings)("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});

test("preserves existing domestic variant and retailer identities", () => {
  expect(getRoutineLookupProduct("lookup:phymongshe:574")).toMatchObject({category: "cleanser", volume: "300ml"});
  expect(getRoutineLookupProduct("lookup:phymongshe:1334")).toMatchObject({category: "toner", volume: "35ml"});
  expect(getRoutineLookupProduct("lookup:phymongshe:1340")).toMatchObject({category: "toner", volume: "150ml"});
  expect(getRoutineLookupProduct("listed:052b4406dea89493b0222e09")).toBeTruthy();
  expect(getRoutineLookupProduct("listed:93d75bbf7da65843c1fb0cd6")).toBeTruthy();
  expect(getRoutineLookupProduct("listed:226bde36d590c8246d04925b")).toBeTruthy();
});

test.each(verifiedListings)("keeps exact reviewed domestic formula $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const formula = formulas[listing.id];
  expect(formula.ingredients).toHaveLength(reviewed.get(listing.id));
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, {...product, volume:"999ml"}, Date.parse(formula.checkedAt))).toBeNull();
});

test.each(unverifiedListings)("keeps unreviewed domestic formula unavailable $name", listing => {
  expect(formulas[listing.id]).toBeUndefined();
  expect(readOfficialFormula(null, getRoutineLookupProduct(listing.id))).toBeNull();
});
