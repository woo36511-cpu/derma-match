import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:f0d320197ddfcef586b7cee6",
    "name": "플로위 그리너리 카밍 토너 패드",
    "brand": "플로위",
    "brandAlias": "flowy",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "162",
    "listingUrl": "https://www.flowy.co.kr/product/%EA%B7%B8%EB%A6%AC%EB%84%88%EB%A6%AC-%EC%B9%B4%EB%B0%8D-%ED%86%A0%EB%84%88-%ED%8C%A8%EB%93%9C/162/category/1/display/2/?icid=MAIN.product_listmain_1",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1c018ea0abcc29a014de0233",
    "name": "플로위 그리너리 카밍 앰플",
    "brand": "플로위",
    "brandAlias": "flowy",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "85",
    "listingUrl": "https://www.flowy.co.kr/product/%EA%B7%B8%EB%A6%AC%EB%84%88%EB%A6%AC-%EC%B9%B4%EB%B0%8D-%EC%95%B0%ED%94%8C/85/category/1/display/3/?icid=MAIN.product_listmain_2",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:df805afc6b4097e389cdd187",
    "name": "플로위 그리너리 워터 카밍 크림",
    "brand": "플로위",
    "brandAlias": "flowy",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "90",
    "listingUrl": "https://www.flowy.co.kr/product/detail.html?cate_no=1&product_no=90",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ec4ddd939aba015646096488",
    "name": "플로위 PDRN 트리플 코어 앰플 미니",
    "brand": "플로위",
    "brandAlias": "flowy",
    "category": "serum",
    "volume": "10g",
    "sourceProductId": "136",
    "listingUrl": "https://flowy.co.kr/product/pdrn-%ED%8A%B8%EB%A6%AC%ED%94%8C-%EC%BD%94%EC%96%B4-%EC%95%B0%ED%94%8C-%EB%AF%B8%EB%8B%88/136/category/91/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:c6d54c9184a6c5e992bc982a",
    "name": "플로위 그리너리 카밍 앰플 미니",
    "brand": "플로위",
    "brandAlias": "flowy",
    "category": "serum",
    "volume": "10g",
    "sourceProductId": "88",
    "listingUrl": "https://flowy.co.kr/product/%EA%B7%B8%EB%A6%AC%EB%84%88%EB%A6%AC-%EC%B9%B4%EB%B0%8D-%EC%95%B0%ED%94%8C-%EB%AF%B8%EB%8B%88/88/category/91/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

const reviewedCounts = new Map([["listed:f0d320197ddfcef586b7cee6",41],["listed:1c018ea0abcc29a014de0233",61],["listed:df805afc6b4097e389cdd187",56]]);
const unverifiedListings = listings.filter(listing => !reviewedCounts.has(listing.id));
const verifiedListings = listings.filter(listing => reviewedCounts.has(listing.id));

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

test("keeps existing PDRN offers and full size and mini identities separate", () => {
  const full = getRoutineLookupProduct("listed:d61c40ad237734ce486514e6");
  const cream = getRoutineLookupProduct("listed:969ae7ec26bb700ec47c0e4e");
  expect(full.name).toContain("30ml");
  expect(cream.name).toContain("50ml");
  expect(getRoutineLookupProduct("listed:ec4ddd939aba015646096488").id).not.toBe(full.id);
  expect(getRoutineLookupProduct("listed:c6d54c9184a6c5e992bc982a").id).not.toBe("listed:1c018ea0abcc29a014de0233");
});

test.each(unverifiedListings)("keeps unverified FlowY product $name without a formula", listing => {
  expect(formulas[listing.id]).toBeUndefined();
  expect(readOfficialFormula(null, getRoutineLookupProduct(listing.id))).toBeNull();
});

test.each(verifiedListings)("verifies exact domestic FlowY legal disclosure for $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const formula = formulas[listing.id];
  const now = Date.parse(formula.checkedAt);
  expect(formula.ingredients).toHaveLength(reviewedCounts.get(listing.id));
  expect(readOfficialFormula(null, product, now)).toBe(formula);
  expect(formula.sourceUrl).toBe(listing.listingUrl);
  expect(readOfficialFormula(null, {...product, volume: "1ml"}, now)).toBeNull();
});
