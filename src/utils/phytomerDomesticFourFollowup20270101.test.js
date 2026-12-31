import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const offers = [
  ["listed:afd041766cf533131b5897f7", "피토메르 로제비자쥐 클렌징 젤", "150ml", "cleanser", "387"],
  ["listed:c97cb3a6b6e72f9761e10a64", "피토메르 오제나제 에뮬지옹 토닉", "250ml", "toner", "112"],
  ["listed:158b7dca28624aae42f760e2", "피토메르 올리고퍼포먼스 프로텍티브 안티옥시던트 세럼", "30ml", "serum", "492"],
  ["listed:06923a37be6e7b8985413728", "피토메르 이드라 오리지널 멜팅크림", "100ml", "moisturizer", "105"],
];

test.each(offers)("finds and restores the exact domestic Phytomer offer %s", (id, name, volume, category, sku) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id, name, volume, category, sourceProductId: sku, listingOnly: true, formulaVerified: false,
  });
  expect(new URL(product.listingUrl).pathname.split("/").filter(Boolean).pop()).toBe(sku);
  expect(exactRoutineLookupProducts(name + " " + volume, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  const slot = category === "moisturizer" ? "cream" : category;
  expect(getRankedProductCandidates(slot, 30).some(candidate => candidate.id === id)).toBe(false);
});

test("preserves the independently registered 30ml cream", () => {
  const existing = getRoutineLookupProduct("listed:f2374526c8acf68f97eb3900");
  expect(existing).toBeTruthy();
  expect(exactRoutineLookupProducts("피토메르 이드라 오리지널 멜팅크림 100ml", "moisturizer"))
    .not.toContain(existing);
});
