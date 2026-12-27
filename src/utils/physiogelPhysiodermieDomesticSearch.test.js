import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:0e2c584a3cbc2d44493d4b27",
    "name": "피지오겔 시카 포맨 카밍 플루이드",
    "brand": "피지오겔",
    "brandAlias": "physiogel",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "1843",
    "listingUrl": "https://www.physiogel.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=1843",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:f4ad5298561d7ea53df44106",
    "name": "피지오겔 DMT 포맨 플루이드",
    "brand": "피지오겔",
    "brandAlias": "physiogel",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "403",
    "listingUrl": "https://www.physiogel.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=403",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7ce364b2b15f3f963c44f785",
    "name": "피지오겔 데일리뮨 비타민C 항산화 앰플 세럼",
    "brand": "피지오겔",
    "brandAlias": "physiogel",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "187",
    "listingUrl": "https://www.physiogel.co.kr/product/detail.html?cate_no=29&display_group=1&product_no=187",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:92c9ea1e4ef99001e3b1fd87",
    "name": "피지오겔 데일리뮨 비타민C 항산화 앰플 세럼",
    "brand": "피지오겔",
    "brandAlias": "physiogel",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "319",
    "listingUrl": "https://www.physiogel.co.kr/product/detail.html?product_no=319",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ca0d2ca80927aa68eb874ee7",
    "name": "피지오겔 데일리뮨 클래리파잉 투명광채 에센스",
    "brand": "피지오겔",
    "brandAlias": "physiogel",
    "category": "serum",
    "volume": "100ml",
    "sourceProductId": "697",
    "listingUrl": "https://www.physiogel.co.kr/product/detail.html?cate_no=29&display_group=1&product_no=697",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:82ac96da7a9bc827d3684f48",
    "name": "피지오더미 안티 레드니스 마이크로 젤",
    "brand": "피지오더미",
    "brandAlias": "physiodermie",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "88",
    "listingUrl": "https://physiodermie.co.kr/product/%EC%95%88%ED%8B%B0%EB%A0%88%EB%93%9C%EB%8B%88%EC%8A%A4%EB%A7%88%EC%9D%B4%ED%81%AC%EB%A1%9C%EC%A0%A4/88/category/102/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

const reviewedCounts = new Map([["listed:f4ad5298561d7ea53df44106", 26]]);
const reviewedListings = listings.filter(listing => reviewedCounts.has(listing.id));
const unreviewedListings = listings.filter(listing => !reviewedCounts.has(listing.id));

const assertSearchAndHistory = listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
  return product;
};

test.each(unreviewedListings)("finds and restores unreviewed domestic search listing $name", listing => {
  const product = assertSearchAndHistory(listing);
  expect(formulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
});

test.each(reviewedListings)("finds and restores reviewed domestic search listing $name", listing => {
  const product = assertSearchAndHistory(listing);
  const formula = formulas[product.id];
  expect(formula.ingredients).toHaveLength(reviewedCounts.get(listing.id));
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
});

test("preserves existing domestic variant and retailer identities", () => {
  expect(getRoutineLookupProduct("lookup:physiogel:502")).toMatchObject({category: "serum", volume: "10ml"});
  expect(getRoutineLookupProduct("listed:de95998b1b9c9b497ac26de2")).toBeTruthy();
  expect(getRoutineLookupProduct("listed:8426aeca92816ce178da9152")).toBeTruthy();
  expect(getRoutineLookupProduct("listed:cd3af64628f15382b1e87a2f")).toBeTruthy();
});
