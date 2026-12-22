import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import retailListings from "../data/retailRoutineLookup.json";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:68faecef9e8c5039c13fc387",
    "name": "티엘스 콤부차 하이드로 글로우 에센스",
    "category": "serum",
    "volume": "150ml"
  },
  {
    "id": "listed:1a9fb476853f6f9991255a05",
    "name": "티엘스 콤부차 하이드로 글로우 크림",
    "category": "moisturizer",
    "volume": "50ml"
  },
  {
    "id": "listed:246a5280ca3f81118420a8b9",
    "name": "티엘스 화이트 티트리 아크 플러스 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:a02d08a20672b085d313e966",
    "name": "티엘스 화이트 티트리 아크 플러스 클렌징 폼",
    "category": "cleanser",
    "volume": "150ml"
  },
  {
    "id": "listed:3e3468072936b47ba630ec70",
    "name": "티엘스 블랙 빈 세라마이드 세럼",
    "category": "serum",
    "volume": "50ml"
  },
  {
    "id": "listed:a8a520b920a6fb8ec55c4eda",
    "name": "티엘스 블랙 빈 세라마이드 크림",
    "category": "moisturizer",
    "volume": "50ml"
  },
  {
    "id": "listed:68d9345cae7787605f674203",
    "name": "티엘스 레드 오렌지 나이아신아마이드 팩 클렌저",
    "category": "cleanser",
    "volume": "100ml"
  }
];

test.each(listings)("supports searchable and saved routine lookup for $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(retailListings.find(row => row.id === listing.id)).toMatchObject({
    listingOnly: true,
    formulaVerified: false,
  });
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id))
    .not.toContain(listing.id);
});

const reviewedFormulas = [
  {
    "id": "listed:68faecef9e8c5039c13fc387",
    "sourceUrl": "https://telse.co.kr/product/%EC%BD%A4%EB%B6%80%EC%B0%A8-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EA%B8%80%EB%A1%9C%EC%9A%B0-%EC%97%90%EC%84%BC%EC%8A%A4-150ml/112/category/24/display/1/",
    "sku": "112",
    "volume": "150ml",
    "count": 29,
    "hash": "32b54b501a0c3e8c1393d7fa5af7f5c2e9e3fadb0786ff03a1b2ef13a09d08bd"
  },
  {
    "id": "listed:1a9fb476853f6f9991255a05",
    "sourceUrl": "https://telse.co.kr/product/%EC%BD%A4%EB%B6%80%EC%B0%A8-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EA%B8%80%EB%A1%9C%EC%9A%B0-%ED%81%AC%EB%A6%BC-50ml/114/category/24/display/1/",
    "sku": "114",
    "volume": "50ml",
    "count": 57,
    "hash": "23838968064263753777803867d428bbbe8e1f833754b8518ffb7520cb506406"
  }
];

test.each(reviewedFormulas)("shows the exact domestic formula for Telse SKU $sku", ({ id, sourceUrl, sku, volume, count, hash }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId: sku, volume, listingUrl: sourceUrl, officialUrl: sourceUrl });
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(formulas[id]);
  expect(formula).toMatchObject({ sourceUrl, evidenceUrl: sourceUrl, volume });
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
});
