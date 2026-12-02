import { readFile, writeFile } from "node:fs/promises";

const [reportPath, catalogPath = "src/data/routineLookupExpansion.json",
  outputPath = "src/data/verifiedRoutineFormulas.json"] = process.argv.slice(2);
if (!reportPath) throw new Error("Provide an official formula review report");
const read = async path => JSON.parse(await readFile(path, "utf8"));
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
const products = new Map([...catalog.products, ...base.products].map(product => [product.id, product]));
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
  if (!newerReview || review.status !== "formula_analysis_ready_for_review" ||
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
await writeFile(outputPath, JSON.stringify(formulas, null, 2) + "\n");
console.log(`${Object.keys(formulas).length} exact-match official formulas available for routine surveys`);
