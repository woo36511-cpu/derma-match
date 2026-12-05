import { LISTED_EXPERIENCE_ID } from "./productExperienceIdentity";
import { getCatalogExperienceReference } from "./approvedExperienceFit";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct } from "./currentRoutineReview";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { getProductById } from "./productCatalog";
import { getRoutineLookupProduct, getListedExperienceReference } from "./routineLookup";

const categories = new Set(["cleanser", "toner", "serum", "moisturizer", "sunscreen"]);
const usedStatuses = new Set(["consistent", "occasional", "stopped"]);

export function getRecheckExperienceProducts(entries, feedbackTargets, usage) {
  const candidates = new Map();
  const add = (product, savedFormula) => {
    if (!product || product.manual || !categories.has(product.category) ||
        getAdultFacialScopeIssue(product) || candidates.has(product.id)) return;
    const catalog = getProductById(product.id);
    const isListed = LISTED_EXPERIENCE_ID.test(product.id);
    const reference = getCatalogExperienceReference(catalog) ?? (isListed ? getListedExperienceReference(product) : null);
    const officialFormula = reference?.formula ?? (isListed ? null : readOfficialFormula(savedFormula, product));
    const size = (product.volume ?? officialFormula?.volume)?.trim().match(/^(\d+(?:\.\d+)?)\s*(ml|g)$/i);
    const volume = size && Number(size[1]) > 0 ? `${Number(size[1])}${size[2].toLowerCase()}` : null;
    const audit = catalog?.evidence?.domesticFormulaVerified && catalog.evidence.fullIngredientsVerified &&
      catalog.fullIngredients?.length ? catalog.catalogAudit?.reviewedAt : null;
    const checkedAt = officialFormula?.checkedAt ?? audit;
    candidates.set(product.id, {
      id: String(product.id),
      ...(reference && { experienceLookupId: reference.id }),
      name: product.name,
      category: product.category,
      volume,
      officialUrl: reference?.formula.sourceUrl ?? product.officialUrl,
      catalogFormula: officialFormula ?? null,
      catalogFormulaCheckedAt: volume && typeof checkedAt === "string" && Number.isFinite(Date.parse(checkedAt))
        ? new Date(checkedAt).toISOString() : null,
    });
  };

  for (const entry of entries) {
    const product = getCurrentRoutineProduct(entry);
    if (product && usage[product.id]?.status !== "never_used") add(product, entry.officialFormula);
  }
  for (const { product } of feedbackTargets) {
    if (usedStatuses.has(usage[product.id]?.status)) add(getRoutineLookupProduct(product.id));
  }
  return [...candidates.values()];
}
