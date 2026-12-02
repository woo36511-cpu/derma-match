const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const babel = require("@babel/core");

const [rootArg = ".", proposalRef] = process.argv.slice(2);
const root = path.resolve(rootArg);
const src = path.join(root, "src") + path.sep;
const loadJs = require.extensions[".js"];
require.extensions[".js"] = (module, filename) => {
  if (!filename.startsWith(src)) return loadJs(module, filename);
  const source = fs.readFileSync(filename, "utf8");
  const extra = filename === path.join(src, "utils/routineLookup.js") ? "\nexport { searchableEntries };" : "";
  const { code } = babel.transformSync(source + extra, {
    filename, configFile: false, babelrc: false,
    plugins: [require.resolve("@babel/plugin-transform-modules-commonjs")],
  });
  module._compile(code, filename);
};
const from = file => require(path.join(root, file));
const { products } = from("src/data/products");
const { reviewedSunscreen } = from("src/data/reviewedSunscreen");
const { searchableEntries, routineLookupCount, searchRoutineProducts } = from("src/utils/routineLookup");
const { analyzeAdaptiveSkinSurvey } = from("src/utils/analyzeAdaptiveSkinSurvey");
const survey = from("src/data/adaptiveObservationSurvey");
const { getCurrentRoutineContext, makeManualRoutineEntry } = from("src/utils/currentRoutineReview");
const { getRoutinePreferences, buildRoutineAdvice } = from("src/utils/routineAdvice");
const { buildDynamicRoutine, getRankedProductCandidates } = from("src/utils/routineRecommendation");
const { getProductEvidenceStatus } = from("src/utils/productEvidence");
const { qualifyCatalogProducts } = from("src/utils/catalogQualification");
const { pageIdentity } = from("src/utils/discontinuedProducts");
const { getRecommendationBreakdown } = from("src/utils/recommendationScoring");
const { formulaHash } = from("scripts/build-catalog-recheck-queue.cjs");
require.extensions[".js"] = loadJs;

const listings = from("src/data/routineLookupExpansion.json");
const formulas = from("src/data/verifiedRoutineFormulas.json");
const approvals = from("src/data/catalogRecommendationApprovals.json");
const ledger = from("data/catalog-recheck-ledger.json").records;
const scope = new Set(["cleanser", "toner", "serum", "moisturizer", "sunscreen"]);
const slots = ["cleanser", "toner", "serum", "cream", "sunscreen"];
const count = (rows, key) => rows.reduce((counts, item) => {
  const value = key(item);
  counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}, {});
const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const byReviewId = new Map();
for (const row of ledger) {
  for (const key of new Set([row.id, row.recommendationId, ...(row.lookupIds ?? [])].filter(Boolean))) {
    if (!byReviewId.has(key)) byReviewId.set(key, []);
    byReviewId.get(key).push(row);
  }
}

const allQuestions = [...survey.adaptiveObservationQuestions, ...survey.adaptiveSupportQuestions];
const encode = values => Object.fromEntries(Object.entries(values).map(([id, value]) => {
  const option = allQuestions.find(question => question.id === id)?.options.find(option => option.value === value);
  assert(option, `Unknown survey answer ${id}=${value}`);
  return [id, option.label];
}));
const baseAnswers = { skinChange: "steady", observedOil: "none", drynessArea: "none",
  moisturizerUse: "comfortable", washResponse: "comfortable", reactionPattern: "none", surfaceObservation: "normal" };
const creamEntry = reaction => [{ ...makeManualRoutineEntry("테스트용 기존 크림", "moisturizer"), reaction }];
const scenarios = [
  { key: "combination-heavy", values: { observedOil: "tzone", drynessArea: "cheeks", drynessTiming: "day", moisturizerUse: "heavy" }, entries: creamEntry("heavy"), slot: "cream" },
  { key: "dry-wash-tight", values: { drynessArea: "whole", drynessTiming: "wash", washResponse: "tight" }, slot: "cleanser" },
  { key: "oily-sticky", values: { observedOil: "whole", moisturizerUse: "heavy" }, entries: creamEntry("heavy"), slot: "cream" },
  { key: "comfortable", values: {}, entries: creamEntry("comfortable"), slot: "cream" },
  { key: "unknown", values: Object.fromEntries(Object.keys(baseAnswers).map(key => [key, "unknown"])), slot: "cleanser" },
  { key: "dry-wash-comfortable", values: { drynessArea: "whole", drynessTiming: "wash" }, slot: "cleanser" },
  { key: "basic-cleanser-neutral", values: { moisturizerUse: "none" }, slot: "cleanser" },
];
function evaluate(scenario) {
  const profile = analyzeAdaptiveSkinSurvey(encode({ ...baseAnswers, ...scenario.values }));
  const assessment = profile.observationAssessment;
  const currentRoutine = getCurrentRoutineContext(scenario.entries ?? []);
  const { retained, suppressedSlots } = getRoutinePreferences(currentRoutine, assessment.resolvedObservations);
  if (!currentRoutine.rowsBySlot.cream?.length) suppressedSlots.delete("cream");
  const context = { ...currentRoutine, suppressedSlots, mainConcern: "none", basicOnly: true,
    isSensitive: assessment.isSensitive ?? true, skinType: profile.skinType,
    careNeeds: profile.careNeeds, observedSkin: assessment.resolvedObservations };
  const routine = assessment.canRecommendBasics ? buildDynamicRoutine(profile.hydrationLevel, context) : { products: {} };
  const { slot } = scenario;
  const rank = assessment.canRecommendBasics
    ? getRankedProductCandidates(slot, profile.hydrationLevel, context) : [];
  const top = rank.slice(0, 3).map(product => ({
    id: product.id, name: product.name, careProfile: product.careProfile,
    score: getRecommendationBreakdown(product, profile.hydrationLevel, { ...context, slot }).total,
  }));
  const advice = buildRoutineAdvice({ currentRoutine, routine, assessment, plan: {}, retained });
  return {
    key: scenario.key, skinType: profile.skinType, level: profile.hydrationLevel, slot, top,
    chosen: routine.products[slot]?.id ?? null,
    retained: retained[slot] ?? [],
    advice: advice.detail,
    assessment: assessment.status,
    eligibleIds: rank.map(product => product.id),
    decisions: Object.fromEntries(Object.entries(routine.products).map(([key, product]) => [key, product?.id ?? null])),
  };
}

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trim();
const baseline = scenarios.map(evaluate);
const reachable = new Set();
const reachedInSurvey = new Set();
for (const result of baseline) for (const id of result.eligibleIds) reachedInSurvey.add(id);
for (const scenario of scenarios) {
  const profile = analyzeAdaptiveSkinSurvey(encode({ ...baseAnswers, ...scenario.values }));
  if (!profile.observationAssessment.canRecommendBasics) continue;
  for (const slot of slots) {
    const context = { mainConcern: "none", basicOnly: true, isSensitive: profile.observationAssessment.isSensitive ?? true,
      skinType: profile.skinType, careNeeds: profile.careNeeds, observedSkin: profile.observationAssessment.resolvedObservations };
    for (const product of getRankedProductCandidates(slot, profile.hydrationLevel, context)) reachable.add(product.id);
  }
}
for (const id of reachedInSurvey) reachable.add(id);
const active = new Map([...products, reviewedSunscreen].filter(product => getProductEvidenceStatus(product).eligible).map(product => [product.id, product]));
const classified = searchableEntries.filter(row => scope.has(row.category)).map(row => {
  const product = active.get(row.id);
  const formula = formulas[row.id];
  const exact = formula?.name === row.name && formula.category === row.category && formula.sourceUrl === row.officialUrl &&
    normalize(formula.volume) === normalize(row.volume) && Boolean(row.volume) && formula.ingredients?.length > 0;
  const hash = exact ? formulaHash(formula.ingredients) : null;
  const records = (byReviewId.get(row.id) ?? []).filter(record => record.version?.formulaSha256 === hash &&
    hash && normalize(record.version.volume) === normalize(row.volume));
  const versionHold = (byReviewId.get(row.id) ?? []).some(record => record.version?.changed === true ||
    (record.version?.formulaSha256 && hash && record.version.formulaSha256 !== hash));
  const sourceVolumeMissing = !row.volume;
  const identityIssue = !row.officialUrl || sourceVolumeMissing || Boolean(formula && !exact) || versionHold;
  const ready = records.some(record => record.result === "passed" && record.moistureFit &&
    (record.recommendationId || record.sunProtection?.spf));
  return { id: row.id, name: row.name, category: row.category, volume: row.volume ?? null, source: row.officialUrl ?? null,
    exact: Boolean(exact || (product && row.volume && getProductEvidenceStatus(product).formulaVerified)),
    formulaCheckedAt: formula?.checkedAt ?? null,
    classification: product && reachable.has(row.id) ? "reachable" : identityIssue ? "identity"
      : ready ? "readyPending" : "missingEvidence",
    reasons: { sourceVolumeMissing, versionHold, formulaJoinMismatch: Boolean(formula && !exact) },
  };
});
assert.equal(searchableEntries.length, routineLookupCount);

const result = {
  source: git("rev-parse", "HEAD"),
  search: routineLookupCount,
  inScopeSearch: classified.length,
  officialDuplicatePageKeys: listings.products.length -
    new Set(listings.products.map(row => pageIdentity(row.officialUrl) ?? row.officialUrl)).size,
  activeByCategory: count([...active.values()], product => product.category),
  searchUniqueIds: new Set(classified.map(row => row.id)).size,
  searchCategory: count(classified, row => row.category),
  categories: count(classified, row => row.classification),
  nonReachableWithExactFormula: classified.filter(row => row.exact && row.classification !== "reachable").length,
  exactSearchFormula: classified.filter(row => row.exact).length,
  noVolume: classified.filter(row => row.reasons.sourceVolumeMissing).length,
  missingOfficialUrl: classified.filter(row => !row.source).length,
  approvalLinked: qualifyCatalogProducts(approvals, listings, formulas).length,
  approvals: approvals.length,
  ledger: count(ledger, row => row.result),
  rawListings: listings.products.length,
  officialDistinctUrls: new Set(listings.products.map(row => row.officialUrl)).size,
  officialBrands: Object.keys(listings.brands).length,
  activeEvidenceIds: active.size,
  reachableIds: [...reachable],
  searchableReachableIds: classified.filter(row => row.classification === "reachable").map(row => row.id),
  readyPending: classified.filter(row => row.classification === "readyPending"),
  formulaFitHandoff: Object.groupBy(classified.filter(row => row.exact && row.classification === "missingEvidence"),
    row => row.category),
  baseline,
  zeroid: searchRoutineProducts("제로이드 포밍 클렌저", 50).matches.map(({ id, name, volume }) => ({ id, name, volume })),
};

if (proposalRef) {
  const show = file => JSON.parse(git("show", `${proposalRef}:${file}`));
  const proposalApprovals = show("src/data/catalogRecommendationApprovals.json").filter(row =>
    !approvals.some(original => original.id === row.id || original.lookupId === row.lookupId));
  const proposalFormulas = show("src/data/verifiedRoutineFormulas.json");
  const proposalListings = show("src/data/routineLookupExpansion.json");
  const proposalIds = new Set(proposalApprovals.map(row => row.lookupId));
  const proposalByLookup = new Map(proposalListings.products.filter(row => proposalIds.has(row.id)).map(row => [row.id, row]));
  const listingByLookup = new Map(listings.products.map(row => [row.id, row]));
  const identityConflicts = proposalApprovals.filter(row => {
    const proposed = proposalByLookup.get(row.lookupId);
    const current = listingByLookup.get(row.lookupId);
    return !proposed || (current && (current.officialUrl !== proposed.officialUrl ||
      current.category !== proposed.category || (current.volume && normalize(current.volume) !== normalize(proposed.volume)))) ||
      (formulas[row.lookupId] && formulaHash(formulas[row.lookupId].ingredients) !== formulaHash(proposalFormulas[row.lookupId]?.ingredients));
  }).map(row => row.lookupId);
  const eligible = qualifyCatalogProducts(proposalApprovals.filter(row => !identityConflicts.includes(row.lookupId)),
    { ...listings, products: [...listings.products.filter(row => !proposalByLookup.has(row.id)), ...proposalByLookup.values()] },
    { ...formulas, ...Object.fromEntries([...proposalIds].map(id => [id, proposalFormulas[id]])) });
  products.push(...eligible);
  try {
    result.proposal = { ref: proposalRef, identityConflicts, candidates: eligible.map(({ id, name, category, hydrationLevel, texture, careProfile }) =>
      ({ id, name, category, hydrationLevel, texture, careProfile })),
    comparison: scenarios.map(evaluate) };
  } finally {
    products.splice(products.length - eligible.length, eligible.length);
  }
}
console.log(JSON.stringify(result, null, 2));
