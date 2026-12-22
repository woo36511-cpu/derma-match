import { products } from "../data/products";
import { reviewedSunscreen } from "../data/reviewedSunscreen";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import recheckArchive from "../data/formulaRecheckArchive.json";
import { qualifyCatalogProducts } from "./catalogQualification";
import { readOfficialFormula } from "../services/officialCosmetics";
import { buildRoutineSurveyContext, getCurrentRoutineContext } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("reuses the exact Mediheal SKU 957 formula for its listed search ID without duplicating the formula", () => {
  const id = "listed:19ded56a7521e3868cb1b574";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas["lookup:mediheal:957"];
  expect(product).toMatchObject({
    id,
    experienceLookupId: "lookup:mediheal:957",
    name: "메디힐 티트리 진정 수분 세럼",
    category: "serum",
    volume: "40ml",
    officialUrl: "https://www.medihealshop.com/product/%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EC%A7%84%EC%A0%95-%EC%88%98%EB%B6%84-%EC%84%B8%EB%9F%BC-40ml/957/",
  });
  expect(Object.hasOwn(publishedFormulas, id)).toBe(false);
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toBe(formula);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("reads the statutory Korean disclosure for the exact Blanc Nature Calming Serum listing", () => {
  const id = "lookup:blancnature:261";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ category: "serum", volume: "30ml" });
  expect(exactRoutineLookupProducts(product.name, "serum")).toContain(product);
  const active = publishedFormulas[id];
  const archive = recheckArchive.products[id];
  // A genuine hold may archive the fixture, but it cannot become active evidence.
  const archiveIsValid = archive?.eligibility === "review_only" &&
    archive?.currentlyActive === false &&
    archive?.latestRecheck?.reason === "full_formula_or_identity_unconfirmed";
  expect(Boolean(active) || archiveIsValid).toBe(true);
  const saved = active ?? archive.versions[archive.latestRecheck.previousEvidenceHash].previousVerified;
  expect(readOfficialFormula(null, product, Date.parse(saved.checkedAt))).toBe(active ?? null);
  expect(saved.sourceUrl).toBe(product.officialUrl);
  expect(saved.ingredients).toHaveLength(44);
  expect(saved.ingredients.at(-1)).toBe("포타슘하이알루로네이트");
});


function getAbibOfficialProductNumber(value) {
  const url = new URL(value);
  if (url.origin !== "https://abib.com" || url.username || url.password || url.hash) return null;
  if (url.pathname === "/product/detail.html") {
    const numbers = url.searchParams.getAll("product_no");
    return numbers.length === 1 && /^\d+$/u.test(numbers[0]) ? numbers[0] : null;
  }
  return /^\/product\/[^/]+\/(\d+)\/$/u.exec(url.pathname)?.[1] ?? null;
}

function normalizeHistoricalProductName(value) {
  return value
    .toLocaleLowerCase("ko-KR")
    .replace(/\bnew\b/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

// Keep exact historical fixture assertions, but never treat a review-only record as live evidence.
function withVerifiedOrArchivedFixture(id, callback) {
  if (Object.hasOwn(publishedFormulas, id)) return callback();
  const row = recheckArchive.products[id];
  expect(row).toBeDefined();
  expect(row).toMatchObject({ eligibility: "review_only", currentlyActive: false });
  expect(row.latestRecheck.reason).toBe("full_formula_or_identity_unconfirmed");
  const historical = row.versions[row.latestRecheck.previousEvidenceHash].previousVerified;
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, volume: historical.volume, category: historical.category });
  expect(normalizeHistoricalProductName(product.name)).toBe(normalizeHistoricalProductName(historical.name));
  if (id.startsWith("lookup:abib:") && product.officialUrl !== historical.sourceUrl) {
    const sku = id.slice("lookup:abib:".length);
    expect(getAbibOfficialProductNumber(product.officialUrl)).toBe(sku);
    expect(getAbibOfficialProductNumber(historical.sourceUrl)).toBe(sku);
  } else {
    expect(product.officialUrl).toBe(historical.sourceUrl);
  }
  // Check production lookup with the real active map before exercising old fixture assertions.
  expect(readOfficialFormula(null, product, Date.parse(historical.checkedAt))).toBeNull();
  // Test-only injection: verify historical formula invariants without publishing it.
  publishedFormulas[id] = historical;
  try { return callback({ ...product, officialUrl: historical.sourceUrl }); }
  finally {
    delete publishedFormulas[id];
    expect(readOfficialFormula(null, product, Date.parse(historical.checkedAt))).toBeNull();
  }
}

const verifiedFixtureEach = cases => (title, callback) => {
  test.each(cases.map(args => [title.replace("%s", args[0]), ...args]))("%s", (_title, id, ...args) =>
    withVerifiedOrArchivedFixture(id, archivedFixture => callback(id, ...args, archivedFixture)));
};

test("review-only archive is never used by active formula or qualification lookup", () => {
  const positiveControls = [];
  for (const [id, row] of Object.entries(recheckArchive.products)) {
    expect(row.eligibility).toBe("review_only");
    expect(Object.hasOwn(publishedFormulas, id)).toBe(row.currentlyActive);
    if (row.currentlyActive) continue;
    const historical = row.versions[row.latestRecheck.previousEvidenceHash].previousVerified;
    const product = getRoutineLookupProduct(id);
    if (!product) continue;
    expect(readOfficialFormula(null, product, Date.parse(historical.checkedAt))).toBeNull();
    const profile = { lookupId: id, name: product.name, brand: product.brand,
      category: product.category === "moisturizer" ? "cream" : product.category,
      volume: historical.volume, link: historical.sourceUrl, fullIngredients: historical.ingredients,
      sunProtection: { spf: "50+", pa: "++++" } };
    expect(qualifyCatalogProducts([profile], { products: [product] }, publishedFormulas)).toEqual([]);
    // A positive control proves rejection is due to the missing active formula,
    // not a malformed profile or mismatched identity.
    if (product.name === historical.name && product.category === historical.category &&
        product.volume === historical.volume && product.officialUrl === historical.sourceUrl &&
        (!product.sourceMarket || product.sourceMarket === "KR")) {
      positiveControls.push({ id, count: qualifyCatalogProducts([profile], { products: [product] }, { [id]: historical }).length });
    }
  }
  expect(positiveControls.filter(({ count }) => count !== 1)).toEqual([]);
});

test("exact official formulas inform the user's existing routine without assigning a product-fit score", () => {
  const product = getRoutineLookupProduct("lookup:numbuzin:179");
  const saved = publishedFormulas[product.id];
  publishedFormulas[product.id] = {
    name: product.name, category: product.category, volume: product.volume, sourceUrl: product.officialUrl,
    checkedAt: new Date().toISOString(), hydrationSignal: true,
    ingredients: ["정제수", "글리세린", "판테놀", "나이아신아마이드", "알란토인"],
  };
  try {
    const entry = { id: product.id, reaction: "heavy" };
    expect(buildRoutineSurveyContext("yes", [entry]).serum).toMatchObject({
      band: "unknown", reaction: "heavy", listedHumectants: true,
    });
    expect(getCurrentRoutineContext([entry]).currentFamilies).toContain("niacinamide");
    expect(readOfficialFormula(null, { ...product, volume: "100ml" })).toBeNull();
    expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/product" })).toBeNull();
  } finally {
    if (saved) publishedFormulas[product.id] = saved;
    else delete publishedFormulas[product.id];
  }
});

verifiedFixtureEach([
  ["lookup:logicallyskin:48", "70g", "징크옥사이드", false],
  ["lookup:pevonia:616", "15ml", "소듐하이알루로네이트", true],
])("the direct domestic disclosure for %s applies only to the matching lookup size", (id, volume, ingredient, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  const saved = publishedFormulas[id];
  const checkedAt = Date.parse(saved.checkedAt);
  expect(product.volume).toBe(volume);
  expect(readOfficialFormula(null, product, checkedAt)).toMatchObject({
    ingredients: expect.arrayContaining([ingredient]), hydrationSignal,
  });
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, checkedAt)).toBeNull();
});

verifiedFixtureEach([
  ["lookup:arencia:78", 40],
  ["lookup:arencia:42", 29],
  ["lookup:arencia:48", 21],
])("the Arencia domestic 120 g disclosure resolves via the original lookup %s", (id, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  expect(product).toMatchObject({ id, category: "cleanser", volume: "120g" });
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toBe(formula);
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "50g" }, Date.parse(formula.checkedAt))).toBeNull();
});

verifiedFixtureEach([
  ["lookup:roundlab:130", "200ml", 35],
  ["lookup:roundlab:131", "400ml", 19],
  ["lookup:roundlab:202", "200ml", 44],
  ["lookup:roundlab:206", "150ml", 41],
  ["lookup:roundlab:226", "150ml", 32],
  ["lookup:roundlab:254", "150ml", 24],
  ["lookup:roundlab:279", "200ml", 54],
])("the Round Lab disclosure stays tied to searchable domestic cleanser %s", (id, volume, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "cleanser", volume });
  const query = `${product.name} ${volume}`;
  expect(searchRoutineProducts(query, 12, false, ["cleanser"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "50ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:roundlab:200", "150ml", 32],
  ["lookup:roundlab:220", "250ml", 33],
  ["lookup:roundlab:245", "50ml", 35],
])("the Round Lab moisturizer %s keeps its search identity and size-specific disclosure", (id, volume, count) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "moisturizer", volume });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, ["moisturizer"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("cream", 5).map(candidate => candidate.id)).not.toContain(id);
});

verifiedFixtureEach([
  ["lookup:roundlab:286", "moisturizer", "80ml", 48],
  ["lookup:roundlab:196", "sunscreen", "50ml", 47],
  ["lookup:roundlab:199", "sunscreen", "50ml", 62],
  ["lookup:roundlab:208", "sunscreen", "50ml", 35],
])("the Round Lab disclosure for %s resolves the same Korean product and volume", (id, category, volume, count) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, volume, category });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
});
verifiedFixtureEach([
  ["lookup:roundlab:230", "serum", "50ml", 32, true, "판테놀(2,550ppm)"],
  ["lookup:roundlab:265", "toner", "250ml", 43, true, "판테놀(510 ppm)"],
  ["lookup:cosrx:162", "cleanser", "150ml", 24, false, "살리실릭애씨드"],
  ["lookup:cosrx:201", "cleanser", "150ml", 25, false, "소듐클로라이드"],
])("the domestic disclosure remains tied to the lookup SKU %s", (id, category, volume, count, hydrationSignal, ingredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula).toMatchObject({ hydrationSignal, ingredients: expect.arrayContaining([ingredient]) });
  expect(formula.ingredients).toHaveLength(count);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates(category, 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:cosrx:249", "cleanser", "150ml", 24, "살리실릭애씨드"],
  ["lookup:cosrx:403", "cleanser", "150ml", 27, "하이알루로닉애씨드(83 ppb)"],
  ["lookup:cosrx:717", "cleanser", "400ml", 16, "나이아신아마이드"],
  ["lookup:cosrx:341", "serum", "30ml", 12, "프로폴리스추출물(8,767 ppm)"],
])("the Korean single-unit COSRX disclosure matches the searchable SKU %s", (id, category, volume, count, marker) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(marker);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates(category, 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:cosrx:375", "30ml", 24, "병풀뿌리추출물(8,104ppm)"],
  ["lookup:cosrx:671", "20ml", 43, "소듐하이알루로네이트"],
])("the Korean COSRX serum disclosure matches the existing lookup %s", (id, volume, count, marker) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "serum", volume });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, ["serum"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(marker);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("serum", 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:cosrx:763", "serum", "20g", 30,"아스코빅애씨드(23%)"],
  ["lookup:cosrx:737", "moisturizer", "20ml", 51,"카프릴릭/카프릭트라이글리세라이드"],
  ["lookup:cosrx:752", "moisturizer", "80ml", 49,"부틸렌글라이콜"],
])("the current domestic COSRX disclosure matches SKU and size %s", (id, category, volume, count, marker) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(marker);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/product" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5)
    .some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:anua:214", "200ml", 22, "에틸헥실팔미테이트"],
  ["lookup:anua:330", "150ml", 32, "1,2-헥산다이올"],
])("the Korean Anua cleanser disclosure matches the existing product %s", (id, volume, count, ingredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "cleanser", volume });
  expect(searchRoutineProducts(`${product.name} ${volume}`, 12, false, ["cleanser"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(ingredient);
  expect(readOfficialFormula(null, { ...product, volume: "75ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:beplain:43","160ml","cleanser",37],
  ["lookup:anua:463","150ml","cleanser",51],
  ["lookup:anua:389","30g","moisturizer",67],
])("the current Korean official disclosure for %s remains tied to the existing search ID", (id, volume, category, count) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))?.ingredients).toHaveLength(count);
  expect(readOfficialFormula(null, { ...product, volume: "1ml" }, Date.parse(formula.checkedAt))).toBeNull();
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:anua:497","200ml","moisturizer",41],
  ["lookup:anua:325","30ml","serum",51],
])("the Korean disclosure for %s remains tied to its existing search entry", (id, volume, category, count) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))?.ingredients).toHaveLength(count);
  expect(readOfficialFormula(null, { ...product, volume: "1ml" }, Date.parse(formula.checkedAt))).toBeNull();
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).some(candidate => candidate.id === id)).toBe(false);
});
verifiedFixtureEach([
  ["lookup:skin1004:272", "125ml", 23, "포타슘코코일글리시네이트"],
  ["lookup:skin1004:274", "200ml", 14, "솔베스-30테트라올리에이트"],
  ["lookup:skin1004:290", "125ml", 33, "3-O-에틸아스코빅애씨드"],
  ["lookup:skin1004:329", "125ml", 42, "카올린"],
  ["lookup:skin1004:330", "125ml", 37, "살리실릭애씨드"],
])("the Korean SKIN1004 cleanser disclosure stays attached to its existing lookup %s", (id, volume, count, marker) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "cleanser", volume });
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(marker);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:skin1004:381", "cleanser", "200ml", 46, "테트라소듐글루타메이트다이아세테이트", false],
  ["lookup:skin1004:292", "serum", "100ml", 26, "락토바실러스발효물", true],
  ["lookup:skin1004:417", "toner", "210ml", 33, "사과세포배양추출물", true],
])("the SKIN1004 disclosure resolves only for the matching searchable Korean SKU %s", (id, category, volume, count, lastIngredient, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula).toMatchObject({ hydrationSignal });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates(category, 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:skin1004:419", "moisturizer", "75ml", 49, "프랑스해안송껍질추출물", true],
  ["lookup:skin1004:289", "sunscreen", "50ml", 43, "리날룰", false],
  ["lookup:skin1004:321", "sunscreen", "50ml", 35, "아시아틱애씨드", false],
  ["lookup:skin1004:322", "sunscreen", "50ml", 42, "하이알루로닉애씨드", false],
])("the Korean SKIN1004 disclosure resolves only for its existing searchable SKU %s", (id, category, volume, count, lastIngredient, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula).toMatchObject({ hydrationSignal });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
});

test("the water-fit sun serum reuses the previously reviewed Korean formula", () => {
  expect(publishedFormulas[reviewedSunscreen.id].ingredients).toEqual(reviewedSunscreen.fullIngredients);
});

verifiedFixtureEach([
  ["lookup:manyo:1867", "400ml", 50, "포타슘하이알루로네이트"],
  ["lookup:manyo:1000000393", "120ml", 47, "에틸헥실글리세린"],
  ["lookup:manyo:1000000395", "200ml", 38, "세라마이드에이피"],
  ["lookup:manyo:1000000397", "200ml", 34, "리날룰"],
])("the Korean ma:nyo cleanser disclosure remains attached to searchable SKU %s", (id, volume, count, lastIngredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "cleanser", volume });
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.hydrationSignal).toBe(false);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:manyo:76","50ml",67,"세라마이드이오피"],
  ["lookup:manyo:714","80ml",75,"잔탄검"],
  ["lookup:manyo:1651","50ml",68,"에스에이치-폴리펩타이드-2"],
  ["lookup:manyo:1906","60ml",57,"세라마이드이오피(0.0001ppm)"],
])("the Korean ma:nyo moisturizer disclosure remains attached to searchable SKU %s", (id, volume, count, lastIngredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "moisturizer", volume });
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.hydrationSignal).toBe(true);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 5).some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:torriden:136","sunscreen","60ml",51,"말라카이트추출물",false],
  ["lookup:torriden:212","serum","30ml",38,"울금뿌리추출물",true],
  ["lookup:torriden:383","cleanser","120g",51,"말라카이트추출물",false],
  ["lookup:torriden:2294","moisturizer","50ml",53,"마누카잎추출물",true],
])("the Korean Torriden disclosure resolves only for its existing searchable SKU %s", (id, category, volume, count, lastIngredient, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula).toMatchObject({ hydrationSignal });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
});

verifiedFixtureEach([
  ["lookup:torriden:2361","serum","115ml",43,"치자추출물",true],
  ["lookup:torriden:2393","toner","200ml",31,"무화과추출물",true],
  ["lookup:aestura:1117","moisturizer","150ml",38,"올레익애씨드",true],
  ["lookup:aestura:1027","toner","120ml",16,"토코페롤",true],
  ["lookup:aestura:1004","moisturizer","100ml",57,"하이드로제네이티드팜글리세라이즈시트레이트",true],
  ["lookup:aestura:1005","moisturizer","200ml",44,"실리카",true],
  ["lookup:aestura:1007","cleanser","400ml",18,"토코페롤",false],
  ["lookup:aestura:1012","moisturizer","60ml",34,"토코페롤",true],
  ["lookup:aestura:1088","moisturizer","40ml",46,"벼에스에이치-올리고펩타이드-1",true],
  ["lookup:aestura:1099","cleanser","200g",18,"토코페롤",false],
  ["lookup:aestura:1106","moisturizer","100ml",35,"실리카",true],
  ["lookup:aestura:1111","sunscreen","40ml",24,"토코페롤",false],
  ["lookup:aestura:1138","serum","50ml",25,"실리카",true],
  ["lookup:aestura:1139","toner","200ml",18,"창포추출물",true],
  ["lookup:anua:123","toner","250ml",25,"글루코노락톤",true],
  ["lookup:aestura:1152","cleanser","150ml",15,"병풀꽃/잎/줄기추출물",false],
  ["lookup:aestura:1153","cleanser","400ml",15,"병풀꽃/잎/줄기추출물",false],
  ["lookup:anua:231","sunscreen","50ml",41,"에틸헥실글리세린",false],
  ["lookup:anua:294","moisturizer","50ml",39,"향료",true],
  ["lookup:anua:494","moisturizer","80ml",42,"쿼세틴",true],
  ["lookup:anua:538","moisturizer","80ml",65,"올리고펩타이드-2",true],
  ["lookup:aperire:12","toner","150ml",27,"향료",true],
  ["lookup:aperire:13","moisturizer","45ml",39,"향료",true],
  ["lookup:aperire:130","serum","30ml",37,"소듐포스페이트",true],
  ["lookup:aperire:131","moisturizer","45ml",45,"폴리아크릴레이트크로스폴리머-6",true],
  ["lookup:aperire:159","cleanser","120g",46,"달맞이꽃꽃추출물",false],
  ["lookup:aperire:166","sunscreen","50ml",64,"시트릭애씨드",true],
  ["lookup:aperire:176","serum","30ml",68,"리모넨",true],
  ["lookup:aperire:28","serum","30ml",26,"세테아릴알코올",true],
  ["lookup:aplb:192","toner","105ml",34,"가지열매추출물",true],
  ["lookup:aplb:193","serum","40ml",42,"가지열매추출물",true],
  ["lookup:aplb:194","moisturizer","55ml",43,"가지열매추출물",true],
  ["lookup:aplb:195","toner","160ml",34,"가지열매추출물",true],
  ["lookup:aplb:198","sunscreen","40ml",48,"가지열매추출물",true],
  ["lookup:aplb:200","cleanser","80ml",37,"가지열매추출물",false],
  ["lookup:aplb:201","toner","105ml",37,"소듐시트레이트",true],
  ["lookup:aplb:202","serum","40ml",45,"덱스트린",true],
  ["lookup:aplb:203","moisturizer","55ml",46,"가지열매추출물",true],
  ["lookup:aplb:204","toner","160ml",37,"소듐시트레이트",true],
  ["lookup:aplb:205","toner","105ml",33,"소듐시트레이트",true],
  ["lookup:aplb:206","serum","40ml",41,"가지열매추출물",true],
  ["lookup:aplb:207","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:208","toner","160ml",34,"가지열매추출물",true],
  ["lookup:aplb:209","toner","105ml",41,"소듐시트레이트",true],
  ["lookup:aplb:210","serum","40ml",49,"카라멜",true],
  ["lookup:aplb:211","moisturizer","55ml",51,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:212","toner","160ml",41,"소듐시트레이트",true],
  ["lookup:aplb:213","toner","105ml",32,"소듐시트레이트",true],
  ["lookup:aplb:214","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:215","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:216","toner","160ml",32,"소듐시트레이트",true],
  ["lookup:aplb:217","toner","105ml",40,"소듐시트레이트",true],
  ["lookup:aplb:218","serum","40ml",49,"셀룰로오스검",true],
  ["lookup:aplb:219","moisturizer","55ml",51,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:220","toner","160ml",40,"소듐시트레이트",true],
  ["lookup:aplb:223","serum","40ml",40,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:224","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:225","serum","40ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:226","moisturizer","55ml",42,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:227","serum","40ml",40,"가지열매추출물",true],
  ["lookup:aplb:228","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:229","serum","40ml",42,"1,2-헥산다이올",true],
  ["lookup:aplb:230","moisturizer","55ml",43,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:231","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:232","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:233","serum","40ml",42,"1,2-헥산다이올",true],
  ["lookup:aplb:234","moisturizer","55ml",43,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:235","serum","40ml",38,"1,2-헥산다이올",true],
  ["lookup:aplb:236","moisturizer","55ml",40,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:237","serum","40ml",41,"1,2-헥산다이올",true],
  ["lookup:aplb:238","moisturizer","55ml",43,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:239","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:240","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:241","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:242","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:243","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:244","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:245","serum","40ml",38,"1,2-헥산다이올",true],
  ["lookup:aplb:246","moisturizer","55ml",40,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:247","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:248","moisturizer","55ml",40,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:249","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:250","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:251","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:252","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:253","serum","40ml",41,"1,2-헥산다이올",true],
  ["lookup:aplb:254","moisturizer","55ml",43,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:255","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:256","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:257","serum","40ml",39,"1,2-헥산다이올",true],
  ["lookup:aplb:258","moisturizer","55ml",41,"다이포타슘글리시리제이트",true],
  ["lookup:aplb:259","cleanser","105ml",28,"가지열매추출물",false],
  ["lookup:aplb:261","cleanser","160ml",28,"가지열매추출물",false],
  ["lookup:aplb:262","toner","100ml",31,"가지열매추출물",true],
  ["lookup:aplb:269","serum","40ml",40,"소듐디엔에이 (1,000ppt)",true],
  ["lookup:aplb:270","serum","40ml",42,"에스에이치-올리고펩타이드-1 (1,000ppt)",true],
  ["lookup:aplb:271","moisturizer","55ml",44,"에스에이치-올리고펩타이드-1 (1,000ppt)",true],
  ["lookup:aplb:272","serum","40ml",40,"가지열매추출물",true],
  ["lookup:aplb:273","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:274","serum","40ml",40,"가지열매추출물",true],
  ["lookup:aplb:275","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:276","serum","40ml",41,"가지열매추출물",true],
  ["lookup:aplb:277","moisturizer","55ml",43,"가지열매추출물",true],
  ["lookup:aplb:278","serum","40ml",40,"가지열매추출물",true],
  ["lookup:aplb:279","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:280","serum","40ml",39,"가지열매추출물",true],
  ["lookup:aplb:281","moisturizer","55ml",41,"가지열매추출물",true],
  ["lookup:aplb:288","serum","40ml",42,"가지열매추출물",true],
  ["lookup:aplb:289","moisturizer","55ml",44,"가지열매추출물",true],
  ["lookup:aplb:291","moisturizer","55ml",45,"가지열매추출물",true],
  ["lookup:aplb:292","serum","40ml",42,"가지열매추출물",true],
  ["lookup:aplb:293","moisturizer","55ml",44,"가지열매추출물",true],
  ["lookup:aplb:294","serum","40ml",41,"가지열매추출물",true],
  ["lookup:aplb:295","moisturizer","55ml",43,"가지열매추출물",true],
  ["lookup:aplb:296","serum","40ml",40,"가지열매추출물",true],
  ["lookup:aplb:297","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:298","serum","40ml",41,"가지열매추출물",true],
  ["lookup:aplb:299","moisturizer","55ml",43,"가지열매추출물",true],
  ["lookup:aplb:301","moisturizer","55ml",42,"가지열매추출물",true],
  ["lookup:aplb:303","moisturizer","55ml",41,"가지열매추출물",true],
  ["lookup:aprilskin:1009","moisturizer","60ml",44,"리날룰",true],
  ["lookup:aprilskin:1014","cleanser","120ml",41,"리모넨",false],
  ["lookup:aplb:265","sunscreen","40ml",58,"소듐아세틸레이티드하이알루로네이트",true],
  ["lookup:aplb:266","sunscreen","40ml",54,"소듐아세틸레이티드하이알루로네이트",true],
  ["lookup:aplb:268","moisturizer","55ml",42,"소듐디엔에이 (1,000ppt)",true],
])("an official Korean disclosure resolves only for its existing searchable SKU %s", (id, category, volume, count, lastIngredient, hydrationSignal) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula).toMatchObject({ hydrationSignal });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
});

verifiedFixtureEach([
  ["lookup:aplb:259"],
  ["lookup:aplb:261"],
  ["lookup:aplb:262"],
])("the Korean disclosure specifies lotus flower extract for %s", id => {
  const formula = publishedFormulas[id];
  expect(readOfficialFormula(null, getRoutineLookupProduct(id), Date.parse(formula.checkedAt))).toBe(formula);
  expect(formula.ingredients).toContain("연꽃꽃추출물");
  expect(formula.ingredients).not.toContain("연꽃추출물");
});

verifiedFixtureEach([
  ["lookup:abib:132","cleanser","150ml",20,"에틸헥실글리세린",false],
  ["lookup:abib:133","toner","200ml",23,"파스향나무잎추출물",true],
  ["lookup:abib:142","moisturizer","75ml",40,"블루아가베잎추출물",true],
  ["lookup:abib:15","moisturizer","75ml",30,"잔탄검",true],
  ["lookup:abib:186","cleanser","200ml",30,"약모밀추출물 (1 ppb)",false],
  ["lookup:abib:187","toner","150ml",34,"카보머",true],
  ["lookup:abib:200","moisturizer","80ml",48,"카보머",true],
  ["lookup:abib:223","moisturizer","75ml",46,"세린",true],
  ["lookup:abib:306","cleanser","150ml",41,"포타슘하이알루로네이트(0.008 ppm)",false],
  ["lookup:abib:328","sunscreen","23g",32,"엑토인",false],
  ["lookup:abib:330","serum","50ml",56,"잔탄검",true],
  ["lookup:abib:366","toner","200ml",52,"아세틸헥사펩타이드-8",true],
  ["lookup:abib:428","serum","50ml",42,"적색산화철 (CI 77491)",true],
  ["lookup:abib:469","toner","100ml",49,"아세틸헥사펩타이드-8",true],
  ["lookup:abib:551","sunscreen","50ml",41,"셀룰로오스검",true],
  ["lookup:abib:442","serum","50ml",45,"솔비톨",true],
  ["lookup:abib:552","sunscreen","50ml",52,"옥탄다이올",true],
  ["lookup:abib:553","sunscreen","50ml",54,"세라마이드엔피",true],
  ["lookup:abib:554","toner","200ml",42,"하이알루로닉애씨드",true],
  ["lookup:abib:555","moisturizer","75ml",59,"포타슘하이알루로네이트",true],
  ["lookup:abib:558","toner","250ml",38,"쿼세틴",true],
  ["lookup:abib:573","sunscreen","50ml",55,"다이소듐이디티에이",true],
  ["lookup:abib:597","cleanser","120ml",56,"소듐아세틸레이티드하이알루로네이트",false],
  ["lookup:abib:612","serum","30ml",34,"토코페롤",true],
  ["lookup:abib:659","moisturizer","75ml",47,"하이드롤라이즈드하이알루로닉애씨드",true],
  ["lookup:abib:660","serum","30ml",32,"하이드롤라이즈드하이알루로닉애씨드",true],
  ["lookup:abib:665","serum","30ml",20,"토코페롤",true],
  ["lookup:abib:689","serum","50ml",29,"자일로글루칸",true],
  ["lookup:abib:690","moisturizer","75ml",36,"수용성콜라겐",true],
  ["lookup:abib:691","moisturizer","30ml",74,"팔미토일트라이펩타이드-1",true],
  ["lookup:abib:692","moisturizer","50ml",33,"피토스핑고신",true],
  ["lookup:abib:759","moisturizer","30ml",43,"소듐클로라이드",true],
  ["lookup:abib:788","toner","210ml",51,"팔미토일트라이펩타이드-1",true],
  ["lookup:abib:792","moisturizer","50ml",23,"유비퀴논",true],
  ["lookup:abib:796","serum","30ml",53,"팔미토일트라이펩타이드-1",true],
])("the Korean Abib disclosure resolves only for its existing searchable SKU %s", (id, category, volume, count, lastIngredient, hydrationSignal, archivedFixture) => {
  const product = getRoutineLookupProduct(id);
  const formulaProduct = archivedFixture ?? product;
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  if (!archivedFixture) expect(readOfficialFormula(null, formulaProduct, checkedAt)).toBe(formula);
  expect(formula).toMatchObject({ hydrationSignal });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[count - 1]).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...formulaProduct, volume: "20ml" }, checkedAt)).toBeNull();
});

verifiedFixtureEach([
  ["lookup:aprilskin:1034", "37ml", 48, "serum"],
  ["lookup:aprilskin:1057", "135g", 48, "toner"],
  ["lookup:aprilskin:1316", "250ml", 30, "toner"],
  ["lookup:aprilskin:1373", "120g", 64, "cleanser"],
  ["lookup:aprilskin:1371", "30ml", 27, "serum"],
  ["lookup:aprilskin:1372", "150ml", 46, "toner"],
  ["lookup:aprilskin:1510", "110g", 32, "serum"],
  ["lookup:aprilskin:1531", "30ml", 62, "serum"],
  ["lookup:aprilskin:837", "140g", 29, "toner"],
  ["lookup:aprilskin:957", "200g", 29, "cleanser"],
])("publishes the exact Korean Aprilskin disclosure for %s", (id, volume, count, category) => {
  const product = getRoutineLookupProduct(id);
  const saved = publishedFormulas[id];
  const checkedAt = Date.parse(saved.checkedAt);
  expect(product).toMatchObject({ id, category, volume });
  expect(readOfficialFormula(null, product, checkedAt)).toBe(saved);
  expect(saved.ingredients).toHaveLength(count);
  expect(saved.ingredients).toContain("1,2-헥산다이올");
  expect(readOfficialFormula(null, { ...product, volume: "5ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/other" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["lookup:ariul:219", "30매"],
  ["lookup:ariul:335", "60매"],
])("keeps sheet-count search available for %s after confirming the contents size", (id, quantity) => {
  const product = getRoutineLookupProduct(id);
  const query = product.name + " " + quantity;
  expect(exactRoutineLookupProducts(query, product.category)).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [product.category]).matches).toContain(product);
});

verifiedFixtureEach([
  ["lookup:ariul:219", "57g", "toner", 37, "병풀추출물", "리날룰"],
  ["lookup:ariul:330", "15ml", "serum", 104, "정제수", "벤질살리실레이트"],
  ["lookup:ariul:331", "150ml", "cleanser", 24, "정제수", "향료"],
  ["lookup:ariul:332", "200ml", "cleanser", 13, "아이소프로필미리스테이트", "향료"],
  ["lookup:ariul:335", "150ml", "cleanser", 20, "정제수", "향료"],
  ["lookup:ariul:349", "70ml", "serum", 28, "정제수", "소듐아세틸레이티드하이알루로네이트"],
  ["lookup:ariul:372", "150ml", "toner", 53, "정제수", "향료"],
  ["lookup:ariul:388", "120ml", "cleanser", 27, "정제수", "향료"],
  ["lookup:ariul:448", "55g", "cleanser", 22, "옥수수전분", "1,2-헥산다이올"],
  ["lookup:ariul:478", "30ml", "serum", 20, "정제수", "징크피씨에이"],
  ["lookup:ariul:483", "30ml", "serum", 40, "정제수", "트리스(테트라메틸하이드록시피페리딘올)시트레이트"],
  ["lookup:ariul:525", "50ml", "serum", 28, "정제수", "수용성콜라겐"],
  ["lookup:ariul:526", "120ml", "moisturizer", 41, "정제수", "세라마이드이오피"],
  ["lookup:ariul:527", "60ml", "moisturizer", 59, "정제수", "포타슘하이알루로네이트"],
  ["lookup:ariul:579", "200g", "cleanser", 52, "정제수", "리모넨"],
  ["lookup:ariul:586", "60ml", "serum", 34, "정제수", "소듐아세틸레이티드하이알루로네이트(4ppb)"],
])("publishes the exact Korean Ariul disclosure for %s", (id, volume, category, count, first, last) => {
  const product = getRoutineLookupProduct(id);
  const saved = publishedFormulas[id];
  const checkedAt = Date.parse(saved.checkedAt);
  expect(product).toMatchObject({ id, volume, category, officialUrl: saved.sourceUrl });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(saved);
  expect(saved.ingredients).toHaveLength(count);
  expect(saved.ingredients[0]).toBe(first);
  expect(saved.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: "5ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/other" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:aromatica:1146", "100ml", "serum", 6, "정제수", "에틸헥실글리세린"],
  ["lookup:aromatica:1305", "110g", "cleanser", 13, "코코넛야자오일", "리모넨"],
  ["lookup:aromatica:1954", "90g", "moisturizer", 41, "정제수", "리보플라빈(1ppb)"],
  ["lookup:aromatica:2202", "150ml", "cleanser", 29, "에틸헥실팔미테이트", "리모넨"],
  ["lookup:aromatica:2243", "50ml", "moisturizer", 44, "정제수", "리모넨"],
  ["lookup:aromatica:2420", "200ml", "toner", 37, "정제수", "리날룰"],
  ["lookup:aromatica:2421", "150ml", "cleanser", 49, "정제수", "리날룰"],
  ["lookup:aromatica:2697", "300ml", "serum", 6, "정제수", "에틸헥실글리세린"],
  ["lookup:aromatica:2730", "150ml", "cleanser", 49, "정제수", "리날룰"],
])("publishes the exact Korean Aromatica disclosure for %s", (id, volume, category, count, first, last) => {
  const product = getRoutineLookupProduct(id);
  const saved = publishedFormulas[id];
  const checkedAt = Date.parse(saved.checkedAt);
  expect(product).toMatchObject({ id, volume, category, officialUrl: saved.sourceUrl });
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(saved);
  expect(saved.ingredients).toHaveLength(count);
  expect(saved.ingredients[0]).toBe(first);
  expect(saved.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: "5ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/other" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["lookup:aromatica:2697", "lookup:aromatica:1146"],
  ["lookup:aromatica:2730", "lookup:aromatica:2421"],
])("keeps the Korean Aromatica variant %s independently searchable", (variantId, referenceId) => {
  const variant = getRoutineLookupProduct(variantId);
  const reference = getRoutineLookupProduct(referenceId);
  expect(exactRoutineLookupProducts(`${variant.name} ${variant.volume}`, variant.category)).toContain(variant);
  expect(exactRoutineLookupProducts(`${reference.name} ${reference.volume}`, reference.category)).toContain(reference);
  withVerifiedOrArchivedFixture(variantId, () =>
    withVerifiedOrArchivedFixture(referenceId, () => {
      const formula = publishedFormulas[variantId];
      expect(formula.ingredients).toEqual(publishedFormulas[referenceId].ingredients);
      expect(formula.sourceUrl).not.toBe(reference.officialUrl);
      expect(readOfficialFormula(null, { ...variant, officialUrl: reference.officialUrl }, Date.parse(formula.checkedAt))).toBeNull();
    }));
});

verifiedFixtureEach([
  ["lookup:avca:130", "cleanser", "200ml", 20, "병풀추출물"],
  ["lookup:avca:131", "cleanser", "200ml", 42, "포타슘하이알루로네이트"],
  ["lookup:avca:144", "cleanser", "300ml", 24, "제라니올"],
  ["lookup:avca:235", "serum", "100ml", 29, "팔미토일펜타펩타이드-4"],
  ["lookup:avca:236", "serum", "100ml", 31, "포타슘하이알루로네이트"],
  ["lookup:avca:237", "toner", "1000ml", 23, "마데카식애씨드(0.022ppb)"],
  ["lookup:avca:238", "toner", "1000ml", 14, "소듐아세틸레이티드하이알루로네이트(500ppb)"],
  ["lookup:avca:240", "moisturizer", "50ml", 52, "세라마이드이오피"],
  ["lookup:avca:243", "moisturizer", "100ml", 38, "에스에이치-폴리펩타이드-3"],
  ["lookup:avca:244", "serum", "100ml", 39, "포타슘하이알루로네이트"],
  ["lookup:avca:245", "serum", "100ml", 22, "레티놀"],
  ["lookup:avca:246", "serum", "100ml", 41, "에스에이치-폴리펩타이드-3"],
  ["lookup:avca:254", "moisturizer", "100ml", 49, "하이드록시시트로넬알"],
  ["lookup:avca:257", "toner", "1000ml", 30, "캐모마일꽃추출물"],
  ["lookup:avca:258", "serum", "100ml", 24, "바이오플라보노이드"],
  ["lookup:avca:260", "serum", "8g", 32, "리모넨"],
  ["lookup:avca:261", "cleanser", "500ml", 26, "당느릅나무뿌리추출물"],
  ["lookup:avca:265", "moisturizer", "200ml", 42, "포타슘하이알루로네이트"],
  ["lookup:avca:267", "moisturizer", "100ml", 29, "마데카식애씨드"],
  ["lookup:avca:277", "cleanser", "300ml", 60, "카르니틴"],
  ["lookup:avca:278", "toner", "250ml", 42, "Carnitine"],
  ["lookup:avca:279", "serum", "50ml", 31, "세라마이드엔피"],
  ["lookup:avca:294", "serum", "50ml", 29, "토코페릴아세테이트"],
  ["lookup:avca:298", "moisturizer", "500ml", 36, "마데카소사이드"],
  ["lookup:avca:299", "toner", "1000ml", 42, "세라마이드이오피"],
  ["lookup:avca:301", "toner", "400ml", 38, "티아민에이치씨엘"],
  ["lookup:avca:303", "toner", "120ml", 29, "세라마이드이오피"],
  ["lookup:avca:306", "serum", "50ml", 38, "리모넨"],
  ["lookup:avca:307", "moisturizer", "120ml", 35, "포타슘하이알루로네이트"],
  ["lookup:avca:308", "moisturizer", "100ml", 60, "마데카식애씨드"],
  ["lookup:avca:309", "moisturizer", "50ml", 46, "세라마이드이오피"],
  ["lookup:avca:310", "moisturizer", "100ml", 50, "메티오닌"],
  ["lookup:avca:311", "moisturizer", "100ml", 38, "세라마이드이오피"],
  ["lookup:avca:318", "toner", "150ml", 52, "벤질살리실레이트"],
  ["lookup:avca:326", "toner", "150ml", 32, "세라마이드이오피"],
  ["lookup:avca:327", "toner", "150ml", 27, "티아민에이치씨엘"],
  ["lookup:avca:329", "serum", "100ml", 35, "벤질살리실레이트"],
])("publishes the exact Korean AVCA disclosure for %s", (id, category, volume, count, last) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, volume, category, officialUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(`${product.name} ${volume}`, category)).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: volume === "120ml" ? "50ml" : "120ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:avene:3282770138801", "moisturizer", "40ml", 15, "XANTHAN GUM"],
  ["lookup:avene:3282770144130", "moisturizer", "50ml", 28, "XANTHAN GUM"],
])("publishes the exact manufacturer formula for Korean Avene listing %s", (id, category, volume, count, last) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, volume, category, officialUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(`${product.name} ${volume}`, category)).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: volume === "40ml" ? "50ml" : "40ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
verifiedFixtureEach([
  ["lookup:avene:3282770146394", "moisturizer", "50ml", 27, "TRIDECETH-6"],
  ["lookup:avene:3282770148763", "moisturizer", "40ml", 24, "ZINC SULFATE"],
])("publishes the exact official formula for Korean Avene listing %s", (id, category, volume, count, last) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, volume, category, officialUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(`${product.name} ${volume}`, category)).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: "30ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

verifiedFixtureEach([
  ["lookup:banila:1321", "listed:0d6e653712c472052bb24c3c", "200ml", 29, "마데카식애씨드"],
  ["lookup:banila:679", "lookup:banila:679", "200ml", 50, "소듐스테아로일글루타메이트"],
  ["lookup:banila:680", "lookup:banila:680", "150ml", 37, "구아이아줄렌"],
  ["lookup:banila:687", "lookup:banila:687", "150ml", 20, "적색504호"],
  ["lookup:banila:688", "lookup:banila:688", "180g", 37, "세라마이드에이피"],
  ["lookup:banila:689", "lookup:banila:689", "180g", 35, "비피다발효용해물"],
])("publishes the exact official formula for Korean Banila cleanser %s", (id, resolvedId, volume, count, last) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id: resolvedId, category: "cleanser", volume, officialUrl: formula.sourceUrl });
  if (resolvedId !== id) expect(product.experienceLookupId).toBe(id);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("publishes the domestic Suiskin 210ml lotion disclosure on its existing search ID", () => {
  const id = "listed:c3e1a5db48d605d22f78a44";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "moisturizer", volume: "210ml", listingUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(30);
  expect(formula.ingredients.at(-1)).toBe("소듐하이알루로네이트");
  expect(readOfficialFormula(null, { ...product, volume: "150ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:c594f1a43f619bb391feb1c4", "moisturizer", "50ml", 58, "적색산화철"],
  ["listed:980df0b8d68aa20912e39244", "serum", "30ml", 33, "해바라기씨오일"],
  ["listed:1e4c6f9ae53cc6a64492c126", "serum", "30ml", 12, "소듐하이드록사이드"],
  ["listed:7f0747fd5c59c892e98151be", "serum", "30ml", 29, "향료"],
  ["listed:035f91ecb1f03b6ff09243b4", "cleanser", "200ml", 18, "카페일글루코사이드"],
  ["listed:74647280012c65f2af601587", "cleanser", "400ml", 10, "향료"],
  ["listed:65a53468442fb98b5d1aeecf", "cleanser", "400ml", 11, "향료"],
  ["listed:3d71e9938b3bc022e67912e1", "cleanser", "400ml", 11, "소듐하이드록사이드"],
  ["listed:421d73083e88512c33a7e4fd", "moisturizer", "50ml", 31, "향료"],
  ["listed:0e6593235f02663c6ea8cf24", "moisturizer", "40ml", 33, "소듐하이드록사이드"],
  ["listed:32bb036b7e8fad2679d6277f", "moisturizer", "40ml", 10, "시트릭애씨드"],
  ["listed:057c9d297be3bd7193e9b5ef", "toner", "200ml", 9, "향료"],
  ["listed:cc745f54161376ec7e4d8b8a", "cleanser", "200ml", 26, "로우스위트블루베리추출물"],
  ["listed:358a24bbf3af56c08945b869", "serum", "50ml", 43, "시스테인"],
])("publishes the domestic disclosed formula for %s with the existing search ID", (id, category, volume, count, last) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, volume, officialUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("publishes the exact official Korean Banobagi glow serum formula without recommendation approval", () => {
  const id = "lookup:banobagi:195";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "serum", volume: "30ml", officialUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(`${product.name} 30ml`, "serum")).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(14);
  expect(formula.ingredients.at(0)).toBe("빙하수");
  expect(formula.ingredients.at(-1)).toBe("에틸헥실글리세린");
  expect(readOfficialFormula(null, { ...product, volume: "50ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("publishes the exact Korean Banobagi Melaclear cream formula without recommendation approval", () => {
  const id = "lookup:banobagi:274";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "moisturizer", volume: "50ml", officialUrl: formula.sourceUrl });
  expect(exactRoutineLookupProducts(`${product.name} 50ml`, "moisturizer")).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(37);
  expect(formula.ingredients.at(0)).toBe("정제수");
  expect(formula.ingredients.at(-1)).toBe("소듐아세틸레이티드하이알루로네이트");
  expect(readOfficialFormula(null, { ...product, volume: "20ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("publishes the exact domestic 150ml Avene thermal water disclosure without recommendation approval", () => {
  const id = "lookup:avene:3282779003131";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({
    id,
    category: "toner",
    volume: "150ml",
    officialUrl: formula.sourceUrl,
  });
  expect(exactRoutineLookupProducts(`${product.name} 150ml`, "toner")).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toEqual(["아벤느 온천수(아쿠아)"]);
  expect(readOfficialFormula(null, { ...product, volume: "300ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("toner", 5).some(candidate => candidate.id === id)).toBe(false);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("publishes the exact domestic LBB 100ml cleanser formula without recommendation approval", () => {
  const id = "listed:1710ae0a3c0394b8dbc010e3";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "cleanser", volume: "100ml" });
  expect(product.officialUrl).toBe(formula.sourceUrl);
  expect(exactRoutineLookupProducts(`${product.name} 100ml`, "cleanser")).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(21);
  expect(formula.ingredients.at(0)).toBe("정제수");
  expect(formula.ingredients.at(-1)).toBe("필리핀오렌지전초오일");
  expect(readOfficialFormula(null, { ...product, volume: "150ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:c47985bcce384f842c5496fb", "65ml", 55, "라이신"],
  ["listed:0bdc31b93c8dd5863ac95fb7", "50ml", 43, "알지닌"],
])("publishes the exact domestic NDP moisturizer formula for %s without recommendation approval", (id, volume, count, last) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category: "moisturizer", volume });
  expect(product.officialUrl).toBe(formula.sourceUrl);
  expect(exactRoutineLookupProducts(`${product.name} ${volume}`, "moisturizer")).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(0)).toBe("정제수");
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});


test("the AVCA 254 domestic disclosure preserves separate ingredient boundaries", () => {
  const id = "lookup:avca:254";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  expect(product).toMatchObject({ id, category: "moisturizer", volume: "100ml" });
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toBe(formula);
  expect(formula.ingredients).toHaveLength(49);
  expect(formula.ingredients).toEqual(expect.arrayContaining([
    "카프릴릭/카프릭트라이글리세라이드",
    "1,2-헥산다이올",
  ]));
  expect(formula.ingredients).not.toContain("카프릴릭/카프릭트라이글리세라이드,1,2-헥산다이올");
  expect(getRankedProductCandidates("cream", 5).some(candidate => candidate.id === id)).toBe(false);
});

test("the Anua peach milk publishes the ordered Korean 150ml formula for its existing search ID", () => {
  const id = "listed:6360979ff31a485a3140337c";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, volume: "150ml", category: "moisturizer" });
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(37);
  expect(formula.ingredients[0]).toBe("복숭아수(77%)");
  expect(formula.ingredients.slice(4, 8)).toEqual([
    "나이아신아마이드(2%)", "메틸트라이메티콘", "1,2-헥산다이올", "락토바실러스발효물",
  ]);
  expect(formula.ingredients[11]).toBe("복숭아추출물");
  expect(formula.ingredients.at(-1)).toBe("향료");
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});


test("the Athe Vital C concentrate publishes the ordered Korean 20ml formula for its existing search ID", () => {
  const id = "listed:55deeb13ce6014c6a5ad3443";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, volume: "20ml", category: "serum", sourceProductId: "51" });
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.ingredients).toHaveLength(53);
  expect(formula.ingredients.slice(0, 8)).toEqual([
    "정제수", "아스코빅애씨드", "다이프로필렌글라이콜", "프로판다이올",
    "글리세린", "에톡시다이글라이콜", "1,2-헥산다이올", "3-O-에틸아스코빅애씨드",
  ]);
  expect(formula.ingredients.at(-1)).toBe("시트로넬올");
  expect(readOfficialFormula(null, { ...product, volume: "30ml" }, checkedAt)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
  expect(getRankedProductCandidates("serum", 5).some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["lookup:aromatica:1146", 6],
  ["lookup:aromatica:1305", 13],
  ["lookup:aromatica:1954", 41],
])("keeps the restored Korean Aromatica formula active for %s", (id, count) => {
  expect(Object.hasOwn(publishedFormulas, id)).toBe(true);
  const product = getRoutineLookupProduct(id);
  const saved = publishedFormulas[id];
  expect(readOfficialFormula(null, product, Date.parse(saved.checkedAt))).toBe(saved);
  expect(saved.ingredients).toHaveLength(count);
});


test.each([
  ["lookup:anua:66", "160ml", 22, "소듐파이테이트", "마데카식애씨드"],
  ["lookup:anua:297", "250ml", 67, "1,2-헥산다이올", "향료"],
])("publishes the current Korean Anua disclosure for %s without recommendation eligibility", (id, volume, count, reviewedIngredient, lastIngredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({ id, category: "toner", volume });
  expect(exactRoutineLookupProducts(product.name, "toner")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["toner"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.sourceUrl).toBe(product.officialUrl);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(reviewedIngredient);
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
  expect(formula.ingredients).not.toContain("1,2-산다이올");
  expect(readOfficialFormula(null, { ...product, volume: "1ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("toner", 5).some(candidate => candidate.id === id)).toBe(false);
});

test("keeps the current Anua B3 zinc serum on hold while the official and retailer declarations conflict", () => {
  const product = getRoutineLookupProduct("lookup:anua:493");
  expect(product).toMatchObject({ category: "serum", volume: "30ml" });
  expect(readOfficialFormula(null, product)).toBeNull();
});

test("publishes the corrected current Anua PDRN glow pad disclosure without recommendation eligibility", () => {
  const id = "lookup:anua:395";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({ id, category: "toner", volume: "180ml" });
  expect(exactRoutineLookupProducts(product.name, "toner")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["toner"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.sourceUrl).toBe(product.officialUrl);
  expect(formula.ingredients).toHaveLength(45);
  expect(formula.ingredients).toContain("1,2-헥산다이올");
  expect(formula.ingredients.at(-1)).toBe("올리고펩타이드-3");
  expect(formula.ingredients).not.toContain("1,2-산다이올");
  expect(readOfficialFormula(null, { ...product, volume: "60ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("toner", 5).some(candidate => candidate.id === id)).toBe(false);
});

test("publishes the corrected current Anua PDRN booster toner disclosure without recommendation eligibility", () => {
  const id = "lookup:anua:442";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({ id, category: "toner", volume: "250ml" });
  expect(exactRoutineLookupProducts(product.name, "toner")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["toner"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.sourceUrl).toBe(product.officialUrl);
  expect(formula.ingredients).toHaveLength(41);
  expect(formula.ingredients).toContain("1,2-헥산다이올");
  expect(formula.ingredients).toContain("안하이드로자일리톨");
  expect(formula.ingredients.at(-1)).toBe("잔탄검");
  expect(formula.ingredients).not.toContain("1,2-산다이올");
  expect(readOfficialFormula(null, { ...product, volume: "150ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("toner", 5).some(candidate => candidate.id === id)).toBe(false);
});

test("reuses the current domestic Anua 494 disclosure after exact identity recheck without recommendation eligibility", () => {
  const id = "lookup:anua:494";
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({
    id,
    name: "아누아 어성초 77 b3징크 수딩 크림",
    category: "moisturizer",
    volume: "80ml",
  });
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.sourceUrl).toBe(product.officialUrl);
  expect(formula.ingredients).toHaveLength(42);
  expect(formula.ingredients).toContain("1,2-헥산다이올");
  expect(formula.ingredients.at(-1)).toBe("쿼세틴");
  expect(readOfficialFormula(null, { ...product, volume: "50ml" }, checkedAt)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 5).some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["lookup:anua:538", "moisturizer", "80ml", 65, "올리고펩타이드-2"],
  ["listed:bcbf63e25ab14e1d458fa21a", "cleanser", "150ml", 28, "리날룰"],
])("publishes the reviewed current domestic disclosure for %s", (id, category, volume, count, lastIngredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = publishedFormulas[id];
  const checkedAt = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({ id, category, volume });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(readOfficialFormula(null, product, checkedAt)).toBe(formula);
  expect(formula.sourceUrl).toBe(product.officialUrl || product.listingUrl);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
  expect(readOfficialFormula(null, { ...product, volume: "10ml" }, checkedAt)).toBeNull();
});
