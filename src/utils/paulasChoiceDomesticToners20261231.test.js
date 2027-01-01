import { createHash } from "crypto";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedOffers = [
  {
    "id": "listed:d437fbab8067e29b9bedd98c",
    "name": "폴라초이스 캄 너리싱 밀키 진정 토너",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "toner",
    "volume": "118ml",
    "sourceProductId": "923-9230",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/923-9230.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2b284ea5085328917b1903a8",
    "name": "폴라초이스 스킨 리커버리 토너",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "toner",
    "volume": "190ml",
    "sourceProductId": "125-1250",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/125-1250.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:4a21f63da476ecfc6e94e8ec",
    "name": "폴라초이스 리지스트 항산화 토너-중건성",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "toner",
    "volume": "118ml",
    "sourceProductId": "767",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/767.html",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(reviewedOffers)("searches and restores the distinct domestic toner $id", offer => {
  const product = getRoutineLookupProduct(offer.id);
  expect(product).toMatchObject(offer);
  expect(exactRoutineLookupProducts(offer.name + " " + offer.volume, "toner")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("toner", 30).some(candidate => candidate.id === offer.id)).toBe(false);
  expect(getRoutineLookupProduct("listed:b8f77560d2abd8a00fb349e8")).toMatchObject({
    id: "listed:b8f77560d2abd8a00fb349e8",
    name: "폴라초이스 리지스트 항산화 토너-지복합성",
    volume: "118ml",
  });
});

const calmToner = reviewedOffers[0];
const formulaCheckedAt = Date.parse("2026-12-31T12:49:29Z");

test("connects only the verified Korean CALM toner 118ml formula", () => {
  const product = getRoutineLookupProduct(calmToner.id);
  expect(product.officialUrl).toBe(calmToner.listingUrl);
  const formula = readOfficialFormula(null, product, formulaCheckedAt);
  expect(formula).toEqual(publishedFormulas[calmToner.id]);
  expect(formula.ingredients).toHaveLength(21);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("d7f24bb53f1ff776bb04aed9d0d6c876676e52abadcd6fe6ecfabe62b2a310d3");
  expect(readOfficialFormula(null, { ...product, volume: "30ml" }, formulaCheckedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...product, sourceMarket: "US" }, formulaCheckedAt)).toBeNull();
});

test("keeps the Korean skin recovery toner searchable without activating either disputed declaration", () => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(reviewedOffers[1].id), Date.parse("2026-12-31T21:50:36Z"))).toBeNull();
  expect(readOfficialFormula(null, getRoutineLookupProduct(reviewedOffers[1].id), Date.parse("2026-12-31T23:45:50Z"))).toBeNull();
  expect(Object.hasOwn(publishedFormulas, reviewedOffers[1].id)).toBe(false);
});
test("connects the independently verified current RESIST dry-skin toner", () => {
  const product = getRoutineLookupProduct(reviewedOffers[2].id);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-31T21:50:36Z"))).toEqual(publishedFormulas[reviewedOffers[2].id]);
  expect(readOfficialFormula(null, product, formulaCheckedAt)).toBeNull();
});
