import catalogApprovals from "../data/catalogRecommendationApprovals.json";
import { heldRoutineIds } from "./heldRoutineIdentity";
import { classifyCleanser } from './cleanserTaxonomy';
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { LISTED_EXPERIENCE_ID, LOOKUP_EXPERIENCE_ID, chooseExperienceReference } from "./productExperienceIdentity";
import listedFormulaSources from "../data/listedFormulaSources.json";
import listedFormulaBridge from "./listedFormulaBridge";
import { isDiscontinued, pageIdentity } from "./discontinuedProducts";
import lookup from "../data/routineLookupProducts.json";
import officialProductPhotos from "../data/officialProductPhotos.json";
import expansion from "../data/routineLookupExpansion.json";
import retailLookup from "../data/retailRoutineLookup.json";
import isFragranceProduct from "./isFragranceProduct.js";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue.js";
import { products } from "../data/products";

export const routineLookupCategories = {
  cleanser: "세안제·클렌징",
  moisturizer: "로션·크림",
  toner: "토너·패드·미스트",
  serum: "세럼·앰플·에센스",
  sunscreen: "자외선 차단제",
  mask: "마스크팩",
  lipCare: "립케어",
};

const categories = {
  cleanser: "cleanser", cleansing_oil: "cleanser", cleansing_milk: "cleanser",
  gel_cleanser: "cleanser", bha_cleanser: "cleanser", enzyme_cleanser: "cleanser",
  cream: "moisturizer", toner: "toner", serum: "serum", sunscreen: "sunscreen",
};
const brandAliases = {
  "라운드랩": "Round Lab", "코스알엑스": "COSRX", "아누아": "Anua", "스킨1004": "SKIN1004",
  "마녀공장": "ma:nyo", "토리든": "Torriden", "에스트라": "Aestura", "세타필": "Cetaphil",
  "일리윤": "Illiyoon", "닥터지": "Dr.G", "이즈앤트리": "Isntree", "피지오겔": "Physiogel",
  "에뛰드": "Etude", "라로슈포제": "La Roche-Posay", "이니스프리": "Innisfree",
  "퓨리토": "Purito", "바이오더마": "Bioderma",
};
const normalize = text => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const legacyIds = new Map(products.flatMap(product =>
  (product.legacyLookupIds ?? []).map(id => [id, product.id]),
));

export function getCanonicalRoutineProductId(id) {
  return legacyIds.get(id) ?? id;
}

const reviewedEntries = products.filter(product => categories[product.category] && !isDiscontinued(product)).map(product => ({
    id: product.id,
    name: product.name,
    brand: product.brand,
    brandAlias: brandAliases[product.brand],
    category: categories[product.category],
    cleanserClassification: classifyCleanser(product),
    volume: product.volume,
    aliases: product.aliases,
    usageArea: product.usageArea,
    image: product.image,
    officialUrl: product.evidence?.sources?.find(source =>
      source.sourceType === "official_domestic_product_page" && source.url?.startsWith("https://"),
    )?.url,
    formulaVerified: product.evidence?.domesticFormulaVerified === true &&
      product.evidence?.fullIngredientsVerified === true && product.fullIngredients?.length > 0,
  }));

const identity = product => [product.brand, product.category, normalize(product.name), normalize(product.volume ?? "")].join(":");
const isSkincareListing = product => !isDiscontinued(product) && Object.hasOwn(routineLookupCategories, product.category) && !isFragranceProduct(product.name);
const baseLookup = lookup.products.filter(product => isSkincareListing(product) && !legacyIds.has(product.id)).map(product => ({ ...product, formulaVerified: false }));
const base = [...reviewedEntries, ...baseLookup];
const namesInBase = new Set(base.map(identity));
const urlsInBase = new Set(base.map(product => pageIdentity(product.officialUrl)).filter(Boolean));
const primaryByPage = new Map(base.flatMap(product => {
  const key = pageIdentity(product.officialUrl);
  return key ? [[key, product]] : [];
}).reverse());
const backCompatLookupIds = new Map();
const additional = [];
for (const product of expansion.products) {
  if (!isSkincareListing(product) || legacyIds.has(product.id)) continue;
  const url = pageIdentity(product.officialUrl);
  const onSamePage = url && urlsInBase.has(url) ? primaryByPage.get(url) : null;
  if (onSamePage && (!onSamePage.volume || !product.volume || normalize(onSamePage.volume) === normalize(product.volume))) {
    backCompatLookupIds.set(product.id, onSamePage.id);
    continue;
  }
  if (namesInBase.has(identity(product))) {
    const matching = base.find(entry => identity(entry) === identity(product));
    if (matching) backCompatLookupIds.set(product.id, matching.id);
    continue;
  }
  additional.push({ ...product, formulaVerified: false, listingOnly: true });
}
const existingListings = [...base, ...additional];
const existingIdentities = new Set(existingListings.map(identity));
const existingPages = new Set(existingListings.map(product => pageIdentity(product.officialUrl)).filter(Boolean));
const activeRetail = retailLookup.filter(product => isSkincareListing(product) &&
  !isDiscontinued({ ...product, link: product.listingUrl }),
);
const retailByPage = new Map(activeRetail.flatMap(product => {
  const page = pageIdentity(product.listingUrl);
  return page && product.volume ? [[page, product]] : [];
}));
const listedReadyById = new Map(listedFormulaBridge.buildListedBridge(retailLookup,
  [...expansion.products, ...lookup.products], [...(expansion.discontinued ?? []), ...(lookup.discontinued ?? [])],
  listedFormulaSources, getAdultFacialScopeIssue).ready.map(p => [p.id, p]));
const reviewedRetailByOfficialId = new Map();
for (const retail of activeRetail) {
  const reviewed = listedReadyById.get(retail.id);
  const officialId = reviewed?.formulaLookupId;
  if (!officialId) continue;
  // Multiple offers must not arbitrarily replace one another's saved ID.
  reviewedRetailByOfficialId.set(officialId,
    reviewedRetailByOfficialId.has(officialId) ? null : reviewed);
}
const usedReviewedRetailIds = new Set();
// Keep the saved routine ID when discovery adds an official row for the same domestic SKU.
const officialEntries = additional.map(product => {
  const page = pageIdentity(product.officialUrl);
  const reviewed = reviewedRetailByOfficialId.get(product.id);
  const retail = reviewed ?? retailByPage.get(page);
  const preserveReviewedRetailId = reviewed && listedFormulaSources[reviewed.id]?.preserveListedLookupId === true;
  // Preserve the reviewed retail ID for an explicitly bound domestic SKU.
  if (!retail || urlsInBase.has(page) || (product.sourceMarket && product.sourceMarket !== "KR") ||
      (!preserveReviewedRetailId && retail.brand !== product.brand) || retail.category !== product.category ||
      (product.volume && normalize(retail.volume) !== normalize(product.volume))) return product;
  backCompatLookupIds.set(product.id, retail.id);
  if (reviewed) usedReviewedRetailIds.add(reviewed.id);
  return { ...product, ...retail,
    ...(preserveReviewedRetailId ? { officialUrl: reviewed.officialUrl } : { experienceLookupId: product.id }), aliases: [...new Set([...(retail.aliases ?? []), product.name])] };
});
const retailEntries = activeRetail.filter(product =>
  !usedReviewedRetailIds.has(product.id) && !existingIdentities.has(identity(product)) &&
  !existingPages.has(pageIdentity(product.listingUrl)),
).map(product => ({ ...(listedReadyById.get(product.id) ?? product), formulaVerified: false, listingOnly: true }));
const entries = [...base, ...officialEntries, ...retailEntries, {
  id: "lookup:iope:37", name: "아이오페 맨 올데이 퍼펙트 올인원", brand: "아이오페",
  brandAlias: "IOPE", category: "moisturizer", volume: "120ml", listingOnly: true,
  officialUrl: "https://iope.com/product/detail.html?product_no=37",
}].map(product => ({ ...product, image: product.image || officialProductPhotos[product.id], allInOne: /올인원|allinone/.test(normalize(product.name)), ...(product.category === 'cleanser' && { cleanserClassification: product.cleanserClassification ?? classifyCleanser(product) }) }));
// Reuse only the public listing. A saved ID stays resolvable without making it a recommendation.
const heldIds = heldRoutineIds(entries, catalogApprovals, verifiedFormulas,
  // Keep the exact historical numeric identity for saved routines even when
  // its confirmed balm is excluded from new search. All other identity gates remain.
  p => isDiscontinued(p) || (p.id !== "lookup:bioderma:1463" && getAdultFacialScopeIssue(p)));
for (const entry of entries) {
  if (!heldIds.has(entry.id)) continue;
  const id = heldIds.get(entry.id);
  legacyIds.set(entry.id, id);
  entry.id = id;
  entry.image = officialProductPhotos[id] || entry.image;
}
const entriesById = new Map(entries.map(product => [product.id, product]));
const searchableEntries = entries.filter(product => !getAdultFacialScopeIssue(product));

const searchWords = text => text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

const index = searchableEntries.map(product => {
  const labels = [product.name, ...(product.aliases ?? [])];
  const names = [...labels, ...(product.volume ? labels.map(label => `${label} ${product.volume}`) : [])].map(normalize);
  const brands = [product.brand, product.brandAlias, brandAliases[product.brand]].filter(Boolean);
  const searchLabels = [...labels, ...brands, product.volume ?? ""];
  const description = [...names, ...searchLabels.map(normalize)].join(" ");
  const productName = normalize(product.name);
  const localBrand = normalize(product.brand ?? "");
  const shortName = localBrand && productName.startsWith(localBrand) ? productName.slice(localBrand.length) : productName;
  const brandNames = brands.map(normalize);

  const words = [...new Set(searchLabels.flatMap(searchWords))];
  return { product, names, description, brandNames, shortName, words };
});

function isOneEditAway(query, word) {
  if (query.length < 3 || /\d/.test(query) || /\d/.test(word) || Math.abs(query.length - word.length) > 1) return false;
  const shorter = query.length <= word.length ? query : word;
  const longer = query.length <= word.length ? word : query;
  let index = 0;
  while (index < shorter.length && shorter[index] === longer[index]) index += 1;
  return shorter.length === longer.length
    ? shorter.slice(index + 1) === longer.slice(index + 1)
    : shorter.slice(index) === longer.slice(index + 1);
}

export const routineLookupCount = searchableEntries.length;
export const officialExpansionCount = additional.filter(product => !getAdultFacialScopeIssue(product)).length;

export function exactRoutineLookupProducts(name, category) {
  const key = normalize(name);
  return index.filter(item => item.product.category === category && item.names.includes(key)).map(item => item.product);
}

export function searchRoutineProducts(query, limit = 12, allInOneOnly = false, categories) {
  const normalized = normalize(query);
  if (allInOneOnly && !normalized) {
    const matches = searchableEntries.filter(product => product.allInOne && (!categories || categories.includes(product.category)));
    return { total: matches.length, matches: matches.slice(0, limit) };
  }
  if (normalized.length < 2) return { total: 0, matches: [] };
  const tokens = query.normalize("NFKC").trim().split(/\s+/).map(normalize).filter(Boolean);
  const ranked = index.flatMap(({ product, names, description, brandNames, shortName, words }) => {
    if ((categories && !categories.includes(product.category)) || (allInOneOnly && !product.allInOne)) return [];
    if (product.allInOne && ["올인원", "allinone"].includes(normalized)) return [{ product, nameRank: 2 }];
    const nameRank = Math.max(...names.map(name => name === normalized ? 3 : name.startsWith(normalized) ? 2 : name.includes(normalized) ? 1 : 0));
    if (nameRank) return [{ product, nameRank: nameRank + 2 }];
    const compactMatch = brandNames.some(brand => {
      const fragment = normalized.startsWith(brand) ? normalized.slice(brand.length)
        : normalized.endsWith(brand) ? normalized.slice(0, -brand.length) : "";
      return fragment.length >= 2 && shortName.includes(fragment);
    });
    if (compactMatch || tokens.every(token => description.includes(token)))
      return [{ product, nameRank: 2 }];
    const unmatched = tokens.filter(token => !description.includes(token));
    if (unmatched.length === 1 && words.some(word => isOneEditAway(unmatched[0], word)))
      return [{ product, nameRank: 1 }];
    return [];
  }).sort((a, b) => b.nameRank - a.nameRank || Number(Boolean(a.product.listingUrl && !a.product.officialUrl)) - Number(Boolean(b.product.listingUrl && !b.product.officialUrl)) || Number(b.product.formulaVerified) - Number(a.product.formulaVerified) ||
    a.product.name.localeCompare(b.product.name, "ko"));
  const hasExistingExact = ranked.some(item => item.nameRank === 5 && !item.product.listingUrl);
  const visible = hasExistingExact ? ranked.filter(item => !item.product.listingUrl) : ranked;
  const exact = visible.filter(item => item.nameRank > 1);
  const matches = exact.length ? exact : visible;
  return { total: matches.length, matches: matches.slice(0, limit).map(({ product }) => product) };
}

export function getRoutineLookupProduct(id) {
  return entriesById.get(getCanonicalRoutineProductId(backCompatLookupIds.get(id) ?? id)) ?? null;
}

const listedAliases = new Map();
for (const [alias, id] of backCompatLookupIds) {
  if (!LISTED_EXPERIENCE_ID.test(id) || !LOOKUP_EXPERIENCE_ID.test(alias)) continue;
  listedAliases.set(id, [...(listedAliases.get(id) ?? []), alias]);
}

// Only explicit SKU links from the existing catalog resolver; no name-based statistical joins.
export function getListedExperienceReference(product, sourceFormulas = verifiedFormulas, now = Date.now()) {
  if (!LISTED_EXPERIENCE_ID.test(product?.id ?? "") || getAdultFacialScopeIssue(product) ||
      (product.sourceMarket && product.sourceMarket !== "KR")) return null;
  const url = product.officialUrl ?? product.listingUrl;
  if (!url?.startsWith("https://")) return null;
  const ids = [...(listedAliases.get(product.id) ?? []), product.id];
  const candidates = [];
  for (const id of ids) {
    const f = sourceFormulas[id];
    if (!f) continue;
    if (f.name !== product.name || f.category !== product.category || f.volume !== product.volume ||
        f.sourceUrl !== url) return null;
    // Use the same published formula validation as the original path; no dynamic brand fallback.
    if (!Number.isFinite(Date.parse(f.checkedAt)) || Date.parse(f.checkedAt) > now + 300000 ||
        now - Date.parse(f.checkedAt) > 90 * 86400000 ||
        !/^\d+(?:\.\d+)?(?:ml|g)$/.test(f.volume) || typeof f.hydrationSignal !== "boolean" ||
        !Array.isArray(f.ingredients) || f.ingredients.length < 5 || f.ingredients.length > 135 ||
        !f.ingredients.every(i => typeof i === "string" && (i.length >= 2 || i === "금") && i.length < 100 && /^[*\p{L}\p{N}/+()\-,. %·]+$/u.test(i))) return null;
    if (sourceFormulas === verifiedFormulas && readOfficialFormula(null, {...product,id,officialUrl:url}, now) !== f) return null;
    candidates.push({id, formula:f});
  }
  return chooseExperienceReference(candidates);
}

// Include only the canonical, published listed candidate, never duplicate an old lookup
// or bypass an approval/hold attached to either identity.
export function getExperienceComparisonListings(listings, approvals, context = {}, sourceFormulas = verifiedFormulas, now = Date.now()) {
  const blocked = new Set(approvals.map(x => x.lookupId));
  const byId = new Map(listings.products.map(p => [p.id,p]));
  for (const row of retailLookup) {
    const product = getRoutineLookupProduct(row.id);
    if (!product || product.id !== row.id) continue;
    const aliases = listedAliases.get(row.id) ?? [];
    const ids = [row.id, ...aliases];
    const ref = getListedExperienceReference(product, sourceFormulas, now);
    if (ids.some(id => blocked.has(id) || context.ownedProductIds?.has(id) || context.personalProductFeedback?.avoided?.has(id))) {
      for (const id of ids) byId.delete(id);
      continue;
    }
    if (!ref || ref.id !== row.id) continue;
    for (const alias of aliases) byId.delete(alias);
    byId.set(row.id,{...product, officialUrl:ref.formula.sourceUrl});
  }
  return {...listings, products:[...byId.values()]};
}

// Read-only snapshot for the isolated photo audit; does not alter the search index.
export function getSearchableCleanserEntries() {
  return searchableEntries.filter(product => product.category === 'cleanser').map(product => ({ ...product }));
}

export function getSearchableRoutinePhotoAuditEntries() {
  return searchableEntries.map(({id,name,brand,brandAlias,category,volume,aliases,officialUrl,listingUrl,image,sourceMarket}) => {
    // Only expose the existing catalog resolver's unique lookup → listed binding.
    const links = listedAliases.get(id);
    const photoLookupId = links?.length === 1 && getRoutineLookupProduct(links[0])?.id === id
      ? links[0] : null;
    return {id,name,brand,brandAlias,category,volume,aliases,officialUrl,listingUrl,image,sourceMarket,
      ...(photoLookupId && { photoLookupId })};
  });
}

// Read-only audit of excluded canonical entries. Never adds them back into search.
export function getExcludedCleanserBalmAuditEntries() {
  return entries.filter(p => getAdultFacialScopeIssue(p) === '클렌징밤 제외 범위')
    .map(({id,name,brand,category,volume,officialUrl,listingUrl}) => ({id,name,brand,category,volume,officialUrl,listingUrl}));
}
