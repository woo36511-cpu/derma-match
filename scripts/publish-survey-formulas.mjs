import bridge from "../src/utils/listedFormulaBridge.js";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";

const [reportPath, catalogPath = "src/data/routineLookupExpansion.json",
  outputPath = "src/data/verifiedRoutineFormulas.json"] = process.argv.slice(2);
if (!reportPath) throw new Error("Provide an official formula review report");
const read = async path => JSON.parse(await readFile(path, "utf8"));
const archivePath = process.env.ROUTINE_FORMULA_RECHECK_ARCHIVE || (resolve(outputPath) === resolve("src/data/verifiedRoutineFormulas.json") ? "src/data/formulaRecheckArchive.json" : null);
if (archivePath && resolve(archivePath) === resolve(outputPath)) throw new Error("Archive must be separate from live formulas");
const archive = archivePath ? await read(archivePath).catch(error => {
  if (error.code === "ENOENT") return { schemaVersion: 1, purpose: "review_only_not_recommendation", products: {} };
  throw error;
}) : null;
if (archive && (archive.schemaVersion !== 1 || archive.purpose !== "review_only_not_recommendation" || !archive.products || Array.isArray(archive.products))) throw new Error("Unrecognized recheck archive");
const [report, catalog, existing, base] = await Promise.all([read(reportPath), read(catalogPath),
  read(outputPath).catch(error => {
    if (error.code === "ENOENT") return {};
    throw error;
  }), read(new URL("../src/data/routineLookupProducts.json", import.meta.url))]);
if (report.scope !== "ingredient_signals_pending_product_fit_review") throw new Error("Unrecognized formula report");
const excluded = new Set((catalog.discontinued ?? []).map(entry => entry.id));
// The Korean 100 mL product page shows squalane on the bottle, but its ingredient table omits it.
// Hold this SKU until the brand confirms the full formula. The search listing can stay available.
excluded.add("lookup:mediheal:1855");
const formulas = {};
const [retail, sources] = await Promise.all([
  read(new URL("../src/data/retailRoutineLookup.json", import.meta.url)),
  read(new URL("../src/data/listedFormulaSources.json", import.meta.url)),
]);
const listed = bridge.buildListedBridge(retail, [...catalog.products, ...base.products],
  [...(catalog.discontinued ?? []), ...(base.discontinued ?? [])], sources, getAdultFacialScopeIssue);
const products = new Map([...catalog.products, ...base.products, ...listed.ready].map(product => [product.id, product]));
for (const product of products.values()) {
  const review = report.products?.[product.id];
  if (excluded.has(product.id) || (product.sourceMarket && product.sourceMarket !== "KR")) continue;
  const saved = existing[product.id];
  const sameReview = review?.name === product.name && review.volume === product.volume &&
    review.officialUrl === product.officialUrl && Number.isFinite(Date.parse(review.attemptedAt));
  const currentSaved = saved?.name === product.name && saved.volume === product.volume &&
    saved.category === product.category && saved.sourceUrl === product.officialUrl &&
    Number.isFinite(Date.parse(saved.checkedAt)) && Array.isArray(saved.ingredients) && saved.ingredients.length > 0;
  const newerReview = sameReview && (!currentSaved || Date.parse(review.attemptedAt) >= Date.parse(saved.checkedAt));
  // A historical hold is never cleared by an older cached discovery report.
  const historicHold = archive?.products?.[product.id]?.latestRecheck;
  const holdTime = Date.parse(historicHold?.attemptedAt);
  const historicalApprovalBlocked = historicHold && !currentSaved && (
    !Number.isFinite(holdTime) || !sameReview || Date.parse(review.attemptedAt) <= holdTime
  );
  if (historicalApprovalBlocked) continue;
  // New listed IDs must carry the exact parser-generated ingredient hash; do not accept partial reports.
  const listedReviewValid = !product.id.startsWith("listed:") || (
    Array.isArray(review?.ingredients) && review.ingredients.length >= 5 && review.ingredients.length <= 135 &&
    review.ingredients.every(i => typeof i === "string" && i.length >= 2 && i.length < 100) &&
    review.hash === createHash("sha256").update(JSON.stringify(review.ingredients)).digest("hex"));
  if (!listedReviewValid || !newerReview || review.status !== "formula_analysis_ready_for_review" ||
      !Array.isArray(review.ingredients) || !review.ingredients.length) {
    if (currentSaved && !(newerReview && review.status === "full_formula_or_identity_unconfirmed")) {
      formulas[product.id] = saved;
    }
    continue;
  }
  formulas[product.id] = {
    name: product.name, category: product.category, volume: product.volume, sourceUrl: product.officialUrl,
    checkedAt: review.attemptedAt, ingredients: review.ingredients,
    hydrationSignal: product.category !== "cleanser" && review.ingredients.some(ingredient =>
      /^(?:글리세린|판테놀|히알루론산|소듐하이알루로네이트|glycerin|panthenol|hyaluronic acid|sodium hyaluronate)$/iu.test(ingredient.trim())),
  };
}
if (archive) {
  for (const [id, saved] of Object.entries(existing)) {
    if (Object.hasOwn(formulas, id)) continue;
    const product = products.get(id), review = report.products?.[id];
    const hash = createHash("sha256").update(JSON.stringify(saved)).digest("hex");
    const row = archive.products[id] ??= { eligibility: "review_only", versions: {} };
    row.versions[hash] ??= { previousVerified: saved };
    const reason = excluded.has(id) ? "excluded_or_discontinued" : !product ? "listing_missing" : product.sourceMarket && product.sourceMarket !== "KR" ? "market_unconfirmed" : review?.status ?? "identity_or_evidence_unconfirmed";
    const attemptedAt = [review?.attemptedAt, report.checkedAt, saved.checkedAt].filter(value => Number.isFinite(Date.parse(value))).sort((a,b) => Date.parse(b)-Date.parse(a))[0] ?? null;
    row.latestRecheck = { reason, attemptedAt, sourceUrl: product?.officialUrl ?? null, previousEvidenceHash: hash,
      ...(reason === "full_formula_or_identity_unconfirmed" && review?.failureReason ? { failureReason: review.failureReason, retryAction: review.retryAction ?? null } : {}) };
  }
  for (const [id, row] of Object.entries(archive.products)) {
    row.currentlyActive = Object.hasOwn(formulas, id);
    row.eligibility = "review_only";
  }
  // Save history first: archive failure aborts before changing active formulas.
  await mkdir(dirname(archivePath), { recursive: true });
  const temporary = archivePath + "." + process.pid + ".tmp";
  await writeFile(temporary, JSON.stringify(archive, null, 2) + "\n");
  await rename(temporary, archivePath);
  console.log(`${Object.keys(archive.products).length} historical formula records archived for recheck only`);
}
await writeFile(outputPath, JSON.stringify(formulas, null, 2) + "\n");
console.log(`${Object.keys(formulas).length} exact-match official formulas available for routine surveys`);
