const { readFileSync, writeFileSync, existsSync } = require("node:fs");
const path = require("node:path");
const babel = require("@babel/core");

const root = path.resolve(__dirname, "..");
const sourceDir = path.join(root, "src") + path.sep;
const loadJavaScript = require.extensions[".js"];
require.extensions[".js"] = (module, filename) => {
  if (!filename.startsWith(sourceDir)) return loadJavaScript(module, filename);
  const { code } = babel.transformSync(readFileSync(filename, "utf8"), {
    filename, babelrc: false, configFile: false,
    plugins: [require.resolve("@babel/plugin-transform-modules-commonjs")],
  });
  module._compile(code, filename);
};

const { products: recommendations } = require("../src/data/products");
const { getProductEvidenceStatus } = require("../src/utils/productEvidence");
const getAdultFacialScopeIssue = require("../src/utils/getAdultFacialScopeIssue");
const { isDiscontinued, pageIdentity } = require("../src/utils/discontinuedProducts");
const { reviewedSunscreen } = require("../src/data/reviewedSunscreen");
const { trialSunscreen } = require("../src/utils/basicTrialProducts");
require.extensions[".js"] = loadJavaScript;

const base = require("../src/data/routineLookupProducts.json");
const expansion = require("../src/data/routineLookupExpansion.json");
const formulas = require("../src/data/verifiedRoutineFormulas.json");
const photos = require("../src/data/officialProductPhotos.json");
const [output, discoveryPath, reviewPath, retailerPath, recheckOutput] = process.argv.slice(2);
if (!output) throw new Error("Provide a catalog audit output path");
const read = filename => filename && existsSync(filename) ? JSON.parse(readFileSync(filename, "utf8")) : {};
const discovery = read(discoveryPath);
const reviews = read(reviewPath).products ?? {};
const retailer = read(retailerPath);
const volumes = /^\d+(?:\.\d+)?(?:ml|g|매)$/i;
function isHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

function matchesFormula(product, formula, sourceUrl) {
  return formula?.name === product.name && Boolean(product.volume) && formula.volume === product.volume &&
    sourceUrl === product.officialUrl && Array.isArray(formula.ingredients) && formula.ingredients.length > 0;
}

const recommendationByLookup = new Map(recommendations.flatMap(product =>
  (product.legacyLookupIds ?? []).map(id => [id, product])));
const rows = recommendations.map(product => {
  const evidence = getProductEvidenceStatus(product);
  return {
    id: product.id, name: product.name, brand: product.brand, category: product.category,
    catalog: "recommendation", volume: product.volume ?? null,
    sourceUrls: evidence.sources.map(source => source.url),
    photoUrl: photos[product.id] || product.image || null,
    formulaStatus: evidence.formulaVerified ? "domestic_formula_verified" : "domestic_formula_needs_review",
    recommendationEligible: evidence.eligible, checkedAt: evidence.lastVerifiedAt,
    issues: evidence.issues,
  };
});

const discontinued = new Map([...(expansion.discontinued ?? []), ...(discovery.discontinued ?? [])]
  .map(product => [product.id, product]));
const listings = new Map([...expansion.products, ...base.products].map(product => [product.id, product]));
for (const candidate of discovery.products ?? []) {
  const existing = listings.get(candidate.id);
  listings.set(candidate.id, { ...existing, ...candidate });
}

const adultFacialListings = [];
for (const product of listings.values()) {
  if (discontinued.has(product.id)) continue;
  const scopeIssue = getAdultFacialScopeIssue(product);
  if (scopeIssue) {
    rows.push({ id: product.id, name: product.name, brand: product.brand, category: product.category,
      catalog: "outside_adult_facial_search", volume: product.volume ?? null, sourceUrls: [product.officialUrl],
      recommendationEligible: false, issues: [scopeIssue] });
    continue;
  }
  adultFacialListings.push(product);
  const review = reviews[product.id];
  const published = formulas[product.id];
  const sameReview = review?.name === product.name && review.volume === product.volume &&
    review.officialUrl === product.officialUrl;
  const checkedFormula = review?.status === "formula_analysis_ready_for_review" &&
    matchesFormula(product, review, review.officialUrl);
  const storedFormula = !sameReview && published?.category === product.category &&
    matchesFormula(product, published, published.sourceUrl);
  const formulaStatus = checkedFormula || storedFormula ? "domestic_formula_verified"
    : sameReview ? review.status : "formula_needs_review";
  const photoUrl = photos[product.id] || product.image || null;
  const issues = [];
  if (!product.name?.trim() || !product.brand?.trim()) issues.push("identity_needs_review");
  if (!isHttps(product.officialUrl)) issues.push("official_source_needs_review");
  if (!volumes.test(product.volume ?? "")) issues.push("exact_volume_needs_review");
  if (!isHttps(photoUrl)) issues.push("photo_needs_review");
  const linked = recommendationByLookup.get(product.id);
  const eligible = Boolean(linked && getProductEvidenceStatus(linked).eligible);
  const recommendationStatus = eligible ? "qualified_via_recommendation_catalog"
    : linked ? "linked_profile_not_eligible"
    : formulaStatus === "domestic_formula_verified" ? "product_fit_review_needed" : "formula_review_needed";
  rows.push({
    id: product.id, name: product.name, brand: product.brand, category: product.category,
    catalog: "official_listing", volume: product.volume ?? null, sourceMarket: product.sourceMarket ?? "KR",
    sourceUrls: [product.officialUrl], photoUrl, formulaStatus, recommendationStatus, recommendationEligible: eligible,
    recommendationProductId: eligible ? linked.id : null,
    productFitReview: checkedFormula ? review.productFitReview ?? null : null,
    ingredientSignals: checkedFormula ? review.ingredientSignals ?? [] : [],
    checkedAt: sameReview ? review.attemptedAt ?? null : storedFormula ? published.checkedAt : null,
    issues,
  });
}

for (const entry of discontinued.values()) {
  rows.push({ ...entry, catalog: "discontinued", recommendationEligible: false });
}
for (const entry of retailer.products ?? []) {
  rows.push({ ...entry, id: entry.goodsNo, catalog: "retailer_listing", recommendationEligible: false });
}

const countBy = (items, field) => items.reduce((counts, item) => {
  const key = item[field];
  counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}, {});
const official = rows.filter(row => row.catalog === "official_listing");
const summary = {
  totalRecords: rows.length,
  byCatalog: countBy(rows, "catalog"),
  mainRecommendationEligible: rows.filter(row => row.catalog === "recommendation" && row.recommendationEligible).length,
  officialRecommendationStatus: countBy(official, "recommendationStatus"),
  mainFormulaVerified: rows.filter(row => row.catalog === "recommendation" && row.formulaStatus === "domestic_formula_verified").length,
  mainMissingPhoto: rows.filter(row => row.catalog === "recommendation" && !row.photoUrl).length,
  officialFormulaStatus: countBy(official, "formulaStatus"),
  officialMissingPhoto: official.filter(row => row.issues.includes("photo_needs_review")).length,
  officialMissingVolume: official.filter(row => row.issues.includes("exact_volume_needs_review")).length,
  officialInvalidSource: official.filter(row => row.issues.includes("official_source_needs_review")).length,
  retailerStatus: countBy(retailer.products ?? [], "status"),
  cleanserSubtypeAudit: require("./cleanser-daily-audit.cjs").readCleanserAudit(root),
};
const { buildCatalogRecheckQueue } = require("./build-catalog-recheck-queue.cjs");
const { records } = require("../data/catalog-recheck-ledger.json");
const toFallback = product => ({ ...product, recommendationEligible: !isDiscontinued(product) });
const existingCatalogRecheck = buildCatalogRecheckQueue({
  recommendations: recommendations.map(product => ({ ...product, recommendationEligible: getProductEvidenceStatus(product).eligible })),
  approvals: require("../src/data/catalogRecommendationApprovals.json"),
  fallbacks: [toFallback({ ...trialSunscreen, brand: "라운드랩", volume: "50ml", officialUrl: trialSunscreen.source }),
    toFallback({ ...reviewedSunscreen, brand: "스킨1004", officialUrl: reviewedSunscreen.link })],
  listings: adultFacialListings, formulas, reviews, discontinued, ledger: records, pageIdentity,
});
const generatedAt = new Date().toISOString();
writeFileSync(output, JSON.stringify({
  generatedAt,
  scope: "stored_catalog_and_available_official_review_results",
  photoCheck: "stored_url_only",
  retailerCoverage: retailer.coverage ?? null,
  summary, products: rows, existingCatalogRecheck,
}, null, 2) + "\n");
if (recheckOutput) writeFileSync(recheckOutput, JSON.stringify({ generatedAt, ...existingCatalogRecheck }, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
console.log("Existing catalog recheck:", JSON.stringify(existingCatalogRecheck.counts));
