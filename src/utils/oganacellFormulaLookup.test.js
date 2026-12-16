import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const calmActiveId = "listed:48fec4b00a814fc5ba2ccaeb";
const bioActiomeTonerId = "listed:57daec9546af07d9ff8a2ec3";
const toneBalancingId = "listed:5bfdba56b64570c4b04f03fa";
const hydrateId = "listed:e98bc1e615b6d596dc8fca89";

test("publishes the reviewed domestic Oganacell Calm Active Cleanser without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(calmActiveId);
  expect(item).toMatchObject({ id: calmActiveId, brand: "오가나셀", category: "cleanser", volume: "120ml", sourceProductId: "715", listingOnly: true });
  expect(exactRoutineLookupProducts(item.name, "cleanser")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cleanser", 10).map(candidate => candidate.id)).not.toContain(calmActiveId);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[calmActiveId]);
  expect(formula.ingredients).toHaveLength(46);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  expect(hash).toBe(3536158006);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});

test("publishes the official domestic Bio Actiome Toner formula without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(bioActiomeTonerId);
  expect(item).toMatchObject({ id: bioActiomeTonerId, brand: "오가나셀", category: "toner", volume: "120ml", sourceProductId: "680", listingOnly: true });
  expect(exactRoutineLookupProducts(item.name, "toner")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["toner"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("toner", 10).map(candidate => candidate.id)).not.toContain(bioActiomeTonerId);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[bioActiomeTonerId]);
  expect(formula.ingredients).toHaveLength(46);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  expect(hash).toBe(1199806320);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});

test("holds the new Tone Balancing Cleanser when the official page omits its full ingredient declaration", () => {
  const item = getRoutineLookupProduct(toneBalancingId);
  expect(item).toMatchObject({ id: toneBalancingId, brand: "오가나셀", category: "cleanser", volume: "120ml", sourceProductId: "806", listingOnly: true });
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
});

test("publishes the exact current Hydrate Cleanser 735 formula without reusing a legacy declaration", () => {
  const item = getRoutineLookupProduct(hydrateId);
  expect(item).toMatchObject({ id: hydrateId, brand: "오가나셀", category: "cleanser", volume: "120ml", sourceProductId: "735", listingOnly: true });
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cleanser", 10).map(candidate => candidate.id)).not.toContain(hydrateId);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[hydrateId]);
  expect(formula).toMatchObject({ name: item.name, category: "cleanser", volume: "120ml", sourceUrl: item.listingUrl });
  expect(formula.ingredients).toHaveLength(54);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  expect(hash).toBe(448608548);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});
