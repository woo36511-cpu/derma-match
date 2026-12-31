import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cleansers = [
  {
    "id": "listed:f3b440b89d6a8ab2e9ed402b",
    "name": "폴라초이스 리지스트 클렌저 - 중건성",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "cleanser",
    "volume": "190ml",
    "sourceProductId": "760-7600",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/760-7600.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ff08f9d403a183b451a201fe",
    "name": "폴라초이스 리지스트 클렌저 - 지복합성",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "cleanser",
    "volume": "190ml",
    "sourceProductId": "783-7830",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/783-7830.html",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(cleansers)("keeps the verified 190ml cleanser offer distinct for $id", row => {
  const product = getRoutineLookupProduct(row.id);
  expect(product).toMatchObject(row);
  expect(exactRoutineLookupProducts(row.name + " 190ml", "cleanser")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 30).some(candidate => candidate.id === row.id)).toBe(false);
});

test.each([
  ["lookup:huxley:233", "moisturizer"],
  ["lookup:huxley:234", "serum"],
])("retains the existing Huxley ID %s with verified 50ml size", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume: "50ml" });
  expect(exactRoutineLookupProducts(product.name + " 50ml", category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
