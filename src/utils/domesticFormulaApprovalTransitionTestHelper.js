// Test-only lifecycle contract for the 18 exact IDs in the independent #1470
// proposal that also occur in the six formula review suites. Other review-only
// assertions (including explicitly disputed IDs) remain unchanged.
import { createHash } from "crypto";
import registry from "../data/basicCareRecommendationApprovals.json";
import { selectReviewedBasicCare } from "./basicCareApprovedOptions";

const transitionIds = new Set([
  "listed:12597ebfb39bbde23df2ac81",
  "listed:1f5f4c1dfe1b43d1a9f4df5e",
  "listed:2b62882fc63c04dbcc79bd05",
  "listed:372740c483915226c81fc5f2",
  "listed:4a21f63da476ecfc6e94e8ec",
  "listed:500dda5982b7e6ee7871950a",
  "listed:6f2763773eb3d933255ed3d0",
  "listed:76fe4d590a9e8e6eb61f5f60",
  "listed:771e2b39166b3ddb9d44f827",
  "listed:77aca3f5dcd4c3b580e24c8b",
  "listed:7ba65e5973275463bb77dc0a",
  "listed:7f40f00a8658146cec90831a",
  "listed:a79a87d840fa03eba99a6073",
  "listed:adc0319db96345978d96be8b",
  "listed:b8f77560d2abd8a00fb349e8",
  "listed:c2ebf155cfa0c63265fbaa4e",
  "listed:c7fa8bd286012d5700efd9a4",
  "listed:f628d1866fdc62d7ce9d758f"
]);
const fingerprint = f => createHash("sha256").update(JSON.stringify([f.name, f.category, f.volume, f.sourceUrl, f.ingredients])).digest("hex");
const bands = [3, 5, 8];
const inputsFor = level => ({
  safety: { blocked: false },
  context: { isSensitive: false, troubleScore: 0, mainConcern: level === 8 ? "oiliness" : "none", level },
  routineReview: { safetyBlocked: false, personalProductFeedback: { avoided: new Set() } },
  retained: [], slotReviews: {}
});
const confirmationFor = level => ({
  adult: true, dry: level === 3, sensitive: false, activeSkinProblem: false,
  irritated: false, barrierCompromised: false, priorProductReaction: false, knownAllergies: []
});

export async function expectExactBasicCareTransition(id, slot, formula, registryRecords = registry.records) {
  const records = registryRecords.filter(row => row.lookupId === id);
  expect(records.length).toBeLessThanOrEqual(transitionIds.has(id) ? 1 : 0);
  const approved = records.length === 1;
  const exact = approved ? {
    lookupId: id, status: "reviewed_basic", formulaHash: fingerprint(formula),
    name: formula.name, volume: formula.volume, sourceUrl: formula.sourceUrl,
    hydrationLevel: null, texture: null, tolerability: "unconfirmed", sensitivitySafe: false
  } : null;
  expect(records.map(row => Object.fromEntries(Object.keys(exact || {}).map(key => [key, row[key]])))).toEqual(approved ? [exact] : []);
  const now = Date.now();
  const select = (level, overrides = {}, candidateRecords = records) => selectReviewedBasicCare({
    inputs: inputsFor(level), confirmation: { ...confirmationFor(level), ...overrides },
    records: candidateRecords, fingerprint, now
  });
  const results = (await Promise.all(bands.map(level => select(level)))).flat();
  // At least one suitable band must actually emit the limited candidate when
  // approved. No record means no candidate; no invented scores are permitted.
  expect(results.length > 0).toBe(approved);
  expect(results.every(row => row.id === id && row.slot === slot &&
    row.formulaHash === exact?.formulaHash && row.hydrationLevel === null &&
    row.texture === null && row.tolerability === "unconfirmed" && row.sensitivitySafe === false)).toBe(true);
  const rejected = await Promise.all(bands.flatMap(level => [
    select(level, { sensitive: true }), select(level, { priorProductReaction: true }),
    select(level, { knownAllergies: ["향료"] }), select(level, {}, []),
    select(level, {}, records.map(row => ({ ...row, formulaHash: "0".repeat(64) })))
  ]));
  expect(rejected.flat()).toEqual([]);
}
