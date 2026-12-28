import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:eddcb7a794f12b086034b6e6",
    "name": "LBB 탄력 진정 100시간 보습 올인원 로션",
    "brand": "LBB",
    "brandAlias": "엘비비",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "552",
    "listingUrl": "https://www.lbbkorea.com/product/lbb-%ED%83%84%EB%A0%A5-%EC%A7%84%EC%A0%95-100%EC%8B%9C%EA%B0%84-%EB%B3%B4%EC%8A%B5-%EC%98%AC%EC%9D%B8%EC%9B%90-%EB%A1%9C%EC%85%98-50ml/552/category/251/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:58f6682e4c60cc0bc9d56448",
    "name": "NDP 엔디피 그린 케이퍼 토너 에센스",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "toner",
    "volume": "140ml",
    "sourceProductId": "786",
    "listingUrl": "https://ndpskin.com/product/%EC%B2%AB%EB%8B%A8%EA%B3%84-%EB%A7%8C%EB%8A%A5-%EA%B7%B8%EB%A6%B0-%EC%BC%80%EC%9D%B4%ED%8D%BC-%ED%86%A0%EB%84%88-%EC%97%90%EC%84%BC%EC%8A%A4/786/category/410/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b756ca5b08e182a06d538eda",
    "name": "NDP 엔디피 초저분자 히알루로닉 수분 미스트",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "793",
    "listingUrl": "https://ndpskin.com/product/%EA%B8%89%EC%86%8D%EC%88%98%EB%B6%84%EC%B6%A9%EC%A0%84-%EC%B4%88%EC%A0%80%EB%B6%84%EC%9E%90-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%9C%EB%8B%89-%EC%88%98%EB%B6%84-%EB%AF%B8%EC%8A%A4%ED%8A%B8/793/category/410/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1553f4eb0c934e0d872fbc44",
    "name": "NDP 엔디피 모링가 햄프 약산성 젤 클렌저",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "805",
    "listingUrl": "https://ndpskin.com/product/%EC%A0%80%EC%9E%90%EA%B7%B9-%EC%A7%84%EC%A0%95-%EB%AA%A8%EB%A7%81%EA%B0%80-%ED%96%84%ED%94%84-%EC%95%BD%EC%82%B0%EC%84%B1-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80/805/category/415/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:45437bacc63126d0212f9d0c",
    "name": "NDP 엔디피 피토뮤신 쌀 스크럽 폼 클렌저",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "809",
    "listingUrl": "https://ndpskin.com/product/%EA%B0%81%EC%A7%88-%ED%94%BC%EB%B6%80%EA%B2%B0-%ED%94%BC%ED%86%A0%EB%AE%A4%EC%8B%A0-%EC%8C%80-%EC%8A%A4%ED%81%AC%EB%9F%BD-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/809/category/415/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:4083bd3f7918ee57bc0dd5ee",
    "name": "NDP 엔디피 그린 케이퍼 딥 하이드레이션 크림",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "moisturizer",
    "volume": "80ml",
    "sourceProductId": "785",
    "listingUrl": "https://ndpskin.com/product/%EA%B0%95%EB%A0%A5-%EB%B3%B4%EC%8A%B5-%EA%B7%B8%EB%A6%B0-%EC%BC%80%EC%9D%B4%ED%8D%BC-%EB%94%A5-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%EC%85%98-%ED%81%AC%EB%A6%BC/785/category/412/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:f97f8b4987b3af09aa3d5768",
    "name": "NDP 엔디피 베베바이옴 유스 액티베이팅 크림",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "799",
    "listingUrl": "https://ndpskin.com/product/%ED%83%84%EB%A0%A5-%ED%81%AC%EB%A6%BC-%EB%B2%A0%EB%B2%A0%EB%B0%94%EC%9D%B4%EC%98%B4-%EC%9C%A0%EC%8A%A4-%EC%95%A1%ED%8B%B0%EB%B2%A0%EC%9D%B4%ED%8C%85-%ED%81%AC%EB%A6%BC/799/category/412/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:4e8bcb6363f1e7805346c63e",
    "name": "NDP 엔디피 석류 비타민씨 미백 앰플",
    "brand": "NDP",
    "brandAlias": "엔디피",
    "category": "serum",
    "volume": "10ml",
    "sourceProductId": "795",
    "listingUrl": "https://ndpskin.com/product/%EB%A9%9C%EB%9D%BC%EB%8B%8C-%EC%BC%80%EC%96%B4-%EB%B9%84%ED%83%80%EB%AF%BCc-%EC%84%9D%EB%A5%98-%EB%AF%B8%EB%B0%B1-%EC%95%B0%ED%94%8C/795/category/413/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("searches, filters, and restores $name", listing => {
  const item = getRoutineLookupProduct(listing.id);
  const category = listing.category;
  const query = `${listing.name} ${listing.volume}`;
  const otherCategory = category === "toner" ? "cleanser" : "toner";
  expect(item).toMatchObject(listing);
  expect(item.id).toBe(`listed:${createHash("sha256").update(item.listingUrl).digest("hex").slice(0, 24)}`);
  expect(exactRoutineLookupProducts(query, category)).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [otherCategory]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const expectedFormulaHashes = {
    "listed:f97f8b4987b3af09aa3d5768": "363269126cd649ff6e03f6fc004c6f49736ad778361d4fd30c1b30c80e032725",
    "listed:4e8bcb6363f1e7805346c63e": "88f3d24e4a49cc646b75ac151af1781fb28c618b3b1f4726a0aaf42eb1e166b4"
  };
  const formula = readOfficialFormula(null, item);
  const actualFormulaHash = formula
    ? createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")
    : null;
  expect(actualFormulaHash).toBe(expectedFormulaHashes[item.id] ?? null);
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

test("retains existing LBB and NDP lookup IDs", () => {
  expect(getRoutineLookupProduct("listed:92d134415301268621b38423")).toMatchObject({ brand: "LBB" });
  expect(getRoutineLookupProduct("listed:4215ff87d6f0093673d0cebf")).toMatchObject({ brand: "NDP" });
});
