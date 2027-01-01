import bridge from "../src/utils/listedFormulaBridge.js";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { formulaHash, safetyReason, hardReasons, archivedBaseline } from "./formula-review-safety.mjs";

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
const [report, catalog, existing, base, retailerDisclosures, legacyDirectDisclosures] = await Promise.all([read(reportPath), read(catalogPath),
  read(outputPath).catch(error => {
    if (error.code === "ENOENT") return {};
    throw error;
  }), read(new URL("../src/data/routineLookupProducts.json", import.meta.url)),
  read(new URL("../data/reviewed-retailer-formula-disclosures.json", import.meta.url)),
  read(new URL("../data/reviewed-legacy-direct-formula-disclosures.json", import.meta.url))]);
if (report.scope !== "ingredient_signals_pending_product_fit_review") throw new Error("Unrecognized formula report");
const excluded = new Set((catalog.discontinued ?? []).map(entry => entry.id));
// The Korean 100 mL product page shows squalane on the bottle, but its ingredient table omits it.
// Hold this SKU until the brand confirms the full formula. The search listing can stay available.
excluded.add("lookup:mediheal:1855");
const formulas = {};
const safetyHolds = new Map();
const [retail, sources] = await Promise.all([
  read(new URL("../src/data/retailRoutineLookup.json", import.meta.url)),
  read(new URL("../src/data/listedFormulaSources.json", import.meta.url)),
]);
const listed = bridge.buildListedBridge(retail, [...catalog.products, ...base.products],
  [...(catalog.discontinued ?? []), ...(base.discontinued ?? [])], sources, getAdultFacialScopeIssue);
const products = new Map([...catalog.products, ...base.products, ...listed.ready].map(product => [product.id, product]));

function aprilskinOfficialSku(value) {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const link = new URL(value);
  if (link.protocol !== "https:" || link.username || link.password || link.port ||
      !["aprilskin.com", "www.aprilskin.com", "m.aprilskin.com"].includes(link.hostname) ||
      link.pathname !== "/product/detail.html") return null;
  const ids = link.searchParams.getAll("product_no");
  return ids.length === 1 && /^\d+$/u.test(ids[0]) ? ids[0] : null;
}

function wasAprilskinIdentityUnreadable(product, saved, review) {
  if (review.failureReason !== "identity_fields_missing_or_unparseable" || review.formulaChanged !== false ||
      !product.id.startsWith("lookup:aprilskin:") || saved.ingredients.length < 5 ||
      typeof saved.hydrationSignal !== "boolean") return false;
  const sku = aprilskinOfficialSku(product.officialUrl);
  return sku !== null && product.id === `lookup:aprilskin:${sku}` && aprilskinOfficialSku(saved.evidenceUrl) === sku;
}

// A reviewed disclosure can retain an exact active record through a parser miss.
// It cannot activate an archived formula or renew its verification date.
function hasReviewedRetailerDisclosure(product, saved, review, lastHold) {
  if (!["identity_fields_missing_or_unparseable", "complete_ingredient_text_missing"].includes(review.failureReason) ||
      review.declarationState !== "absent" || review.formulaChanged !== false ||
      review.observedIngredientHash != null || review.hash != null || review.ingredients != null ||
      hardReasons.has(review.lastAttemptFailureReason)) return false;
  const proof = retailerDisclosures[product.id];
  if (!proof || proof.officialUrl !== product.officialUrl || proof.volume !== product.volume ||
      proof.evidenceUrl !== saved.evidenceUrl || proof.ingredientHash !== formulaHash(saved.ingredients)) return false;
  const checked = Date.parse(proof.checkedAt);
  return Number.isFinite(checked) && checked <= Date.parse(saved.checkedAt) &&
    (!lastHold || checked > Date.parse(lastHold.attemptedAt));
}

// A retained, previously verified direct disclosure is already one reviewed
// source. An absent automatic declaration is not evidence of a changed formula.
// Only retain an active exact record, never extend its verification date or
// restore from history; alternate evidence requires the existing reviewed map.
function hasPreviouslyVerifiedDirectDisclosure(product, saved, review, lastHold) {
  // Some older official publication records predate evidenceUrl. A separately
  // reviewed exact historical publication fingerprint is required for those
  // records; the current parser's lastFormulaHash alone is not proof.
  const proof = legacyDirectDisclosures[product.id];
  const legacyProof = saved.evidenceUrl === undefined && proof &&
    /^[a-f0-9]{40}$/u.test(proof.historicalPublicationCommit) &&
    proof.sourceUrl === product.officialUrl && proof.checkedAt === saved.checkedAt &&
    proof.recordHash === createHash("sha256").update(JSON.stringify(saved)).digest("hex") &&
    proof.formulaHash === formulaHash(saved.ingredients) &&
    review.lastFormulaHash === proof.formulaHash;
  if (retailerDisclosures[product.id] ||
      !["identity_fields_missing_or_unparseable", "complete_ingredient_text_missing"].includes(review.failureReason) ||
      review.declarationState !== "absent" || review.formulaChanged !== false ||
      review.observedIngredientHash != null || review.hash != null || review.ingredients != null ||
      hardReasons.has(review.lastAttemptFailureReason) ||
      (saved.evidenceUrl !== product.officialUrl && !legacyProof) || saved.sourceUrl !== product.officialUrl ||
      typeof saved.hydrationSignal !== "boolean" ||
      saved.ingredients.length < 5 || saved.ingredients.length > 135 ||
      !saved.ingredients.every(i => typeof i === "string" && (i.length >= 2 || i === "금") && i.length < 100)) return false;
  const evidenceUrl = legacyProof ? proof.sourceUrl : saved.evidenceUrl;
  const source = URL.canParse(evidenceUrl) ? new URL(evidenceUrl) : null;
  if (!source || source.protocol !== "https:" || source.username || source.password || source.port || source.hash) return false;
  const checked = Date.parse(saved.checkedAt), attempted = Date.parse(review.attemptedAt);
  return Number.isFinite(checked) && Number.isFinite(attempted) &&
    attempted >= checked && attempted - checked <= 90 * 24 * 60 * 60 * 1000 &&
    (!lastHold || checked > Date.parse(lastHold.attemptedAt));
}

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
  const historicRow = archive?.products?.[product.id];
  const historicHold = historicRow?.latestRecheck;
  const holdTime = Date.parse(historicHold?.attemptedAt);
  const historicalApprovalBlocked = historicHold && !currentSaved && (
    !Number.isFinite(holdTime) || !sameReview || Date.parse(review.attemptedAt) <= holdTime
  );
  const historicHard = hardReasons.has(historicHold?.failureReason);
  if (historicHard && !(currentSaved && Date.parse(saved.checkedAt) > holdTime)) {
    safetyHolds.set(product.id, historicHold.failureReason);
    continue;
  }
  if (historicalApprovalBlocked) continue;
  const safety = newerReview && safetyReason(review, currentSaved ? saved : archivedBaseline(product, historicRow));
  if (safety) {
    safetyHolds.set(product.id, safety);
    continue;
  }
  // Validate new listed formula publications without bypassing the preceding safety and history gates.
  const listedReviewValid = !product.id.startsWith("listed:") || (
    Array.isArray(review?.ingredients) && review.ingredients.length >= 5 && review.ingredients.length <= 135 &&
    review.ingredients.every(i => typeof i === "string" && (i.length >= 2 || i === "금") && i.length < 100) &&
    review.hash === formulaHash(review.ingredients));
  if (!listedReviewValid || !newerReview || review.status !== "formula_analysis_ready_for_review" ||
      !Array.isArray(review.ingredients) || !review.ingredients.length) {
    // The Aprilskin report can fail to read labels that a domestic official detail discloses publicly.
    // Preserve exact prior evidence for this parser failure, while retaining conflicts and explicit holds.
    const unresolved = newerReview && review.status === "full_formula_or_identity_unconfirmed";
    const matchingDeclaration = unresolved && review.failureReason === "identity_fields_missing_or_unparseable" &&
      review.declarationState === "single" && review.observedIngredientHash === formulaHash(saved?.ingredients);
    const safeAprilskin = unresolved && currentSaved && review.declarationState === "absent" &&
      wasAprilskinIdentityUnreadable(product, saved, review);
    const retainedRetailerDisclosure = unresolved && currentSaved &&
      hasReviewedRetailerDisclosure(product, saved, review, historicHold);
    const retainedPreviouslyVerified = unresolved && currentSaved &&
      hasPreviouslyVerifiedDirectDisclosure(product, saved, review, historicHold);
    if (currentSaved && (!unresolved || matchingDeclaration || safeAprilskin || retainedRetailerDisclosure || retainedPreviouslyVerified))
      formulas[product.id] = saved;
    if (retainedPreviouslyVerified)
      console.log(`Retained ${product.id} using its previously verified direct disclosure from ${saved.checkedAt}`);
    if (retainedRetailerDisclosure)
      console.log(`Retained ${product.id} using the reviewed retailer disclosure from ${retailerDisclosures[product.id].checkedAt}`);
    continue;
  }
  if (currentSaved && formulaHash(review.ingredients) === formulaHash(saved.ingredients)) {
    formulas[product.id] = saved;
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
    const reason = safetyHolds.has(id) ? "full_formula_or_identity_unconfirmed" : excluded.has(id) ? "excluded_or_discontinued" : !product ? "listing_missing" : product.sourceMarket && product.sourceMarket !== "KR" ? "market_unconfirmed" : review?.status ?? "identity_or_evidence_unconfirmed";
    const attemptedAt = [review?.attemptedAt, report.checkedAt, saved.checkedAt].filter(value => Number.isFinite(Date.parse(value))).sort((a,b) => Date.parse(b)-Date.parse(a))[0] ?? null;
    row.latestRecheck = { reason, attemptedAt, sourceUrl: product?.officialUrl ?? null, previousEvidenceHash: hash,
      ...(reason === "full_formula_or_identity_unconfirmed" && (safetyHolds.get(id) ?? review?.failureReason) ? { failureReason: safetyHolds.get(id) ?? review.failureReason, retryAction: safetyHolds.has(id) ? "reverify_current_label" : review.retryAction ?? null } : {}) };
  }
  // A newly detected conflict for an already inactive SKU must not disappear merely
  // because there is no current live record to archive.
  for (const [id, reason] of safetyHolds) {
    if (Object.hasOwn(existing, id)) continue;
    const row = archive.products[id], product = products.get(id), review = report.products?.[id];
    if (!row || !product || !review || row.latestRecheck?.failureReason === reason) continue;
    if (!Number.isFinite(Date.parse(review.attemptedAt)) ||
        Date.parse(review.attemptedAt) <= Date.parse(row.latestRecheck?.attemptedAt)) continue;
    row.latestRecheck = { ...row.latestRecheck, reason: "full_formula_or_identity_unconfirmed",
      attemptedAt: review.attemptedAt, sourceUrl: product.officialUrl, failureReason: reason,
      retryAction: "reverify_current_label" };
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
