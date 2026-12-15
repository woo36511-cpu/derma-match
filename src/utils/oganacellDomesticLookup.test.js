import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:5bfdba56b64570c4b04f03fa", "cleanser", "120ml", "806"],
  ["listed:48fec4b00a814fc5ba2ccaeb", "cleanser", "120ml", "715"],
  ["listed:e98bc1e615b6d596dc8fca89", "cleanser", "120ml", "735"],
  ["listed:57daec9546af07d9ff8a2ec3", "toner", "120ml", "680"],
])("preserves the Oganacell search-only identity %s", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오가나셀",
    brandAlias: "OGANACELL",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).hostname).toBe("www.oganacell.com");
  expect(new URL(item.image).hostname.endsWith("oganacell.com")).toBe(true);
  expect(new URL(item.listingUrl).pathname).toContain(`/${sourceProductId}/`);
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category, 5).map(candidate => candidate.id)).not.toContain(id);
});

test.each([
  "listed:5bfdba56b64570c4b04f03fa",
  "listed:e98bc1e615b6d596dc8fca89",
  "listed:57daec9546af07d9ff8a2ec3",
])("keeps the unverified Oganacell formula %s unavailable", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test("publishes the source-verified Calm Active cleanser formula without enabling recommendations", () => {
  const item = getRoutineLookupProduct("listed:48fec4b00a814fc5ba2ccaeb");
  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({
    name: "오가나셀 더마알엑스 캄 액티브 클렌저 120ml",
    category: "cleanser",
    volume: "120ml",
  });
  expect(new URL(formula.sourceUrl).pathname).toContain("/715/");
  expect(formula.ingredients).toHaveLength(46);
  expect(getRankedProductCandidates("cleanser", 5).map(candidate => candidate.id)).not.toContain(item.id);
});

test("keeps the existing Oganacell products on their saved IDs", () => {
  expect(getRoutineLookupProduct("listed:aab749329e8151e5132ed4d2")).toMatchObject({
    name: "오가나셀 더마알엑스 클렌저 120ml",
    category: "cleanser",
  });
  expect(getRoutineLookupProduct("listed:89c46926766c5827b70e49de")).toMatchObject({
    name: "오가나셀 바이오 액티옴 크림 50ml",
    category: "moisturizer",
  });
  expect(getRoutineLookupProduct("listed:2a1eed5914f7fed9035f0b3b")).toMatchObject({
    name: "오가나셀 펩타이드 리커버리 크림 50ml",
    category: "moisturizer",
  });
});
