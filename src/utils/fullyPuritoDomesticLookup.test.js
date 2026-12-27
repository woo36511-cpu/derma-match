import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:e89f74a517fe4affff2452ca",
    "name": "풀리 그린 토마토 토너 패드",
    "brand": "풀리",
    "brandAlias": "FULLY",
    "category": "toner",
    "volume": "60매",
    "sourceProductId": "191",
    "listingUrl": "https://www.full-y.co.kr/product/detail.html?cate_no=1&display_group=4&product_no=191",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:56668ae018842a0b2fd6780c",
    "name": "풀리 포어 펩타이드 피지 멜팅 원스텝 패드",
    "brand": "풀리",
    "brandAlias": "FULLY",
    "category": "cleanser",
    "volume": "50매",
    "sourceProductId": "739",
    "listingUrl": "https://full-y.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=739",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1fd4d3b6454e5819deb6a615",
    "name": "퓨리토 서울 트라넥사믹애씨드 6 나이아신아마이드 10 레티날 세럼",
    "brand": "퓨리토 서울",
    "brandAlias": "PURITO SEOUL",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "5100002003608",
    "listingUrl": "https://chicor.com/goods/5100002003608",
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
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});


test.each([ [listings[0], 31], [listings[1], 33] ])("retains reviewed formula for %j", (listing, count) => {
  const product = getRoutineLookupProduct(listing.id);
  const formula = formulas[listing.id];
  expect(formula).toMatchObject({ name: listing.name, category: listing.category, volume: listing.volume, sourceUrl: listing.listingUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain("1,2-헥산다이올");
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
});

test("Purito unresolved declaration remains unverified", () => {
  const product = getRoutineLookupProduct(listings[2].id);
  expect(formulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
});
