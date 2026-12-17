import { exactSaved, formulaHash } from "./formula-review-safety.mjs";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";

function isPublicEvidenceUrl(value) {
  if (typeof value !== "string" || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password && !url.port;
}

// Share review evidence only. The recipient has its own offer and review history.
// This report must not be interpreted as a second published or approved formula.
export function reviewedFormulaOptionEvidence(product, {
  source, lookupById, verified, archive = {}, reports = new Map(), discontinued = new Set(), now = Date.now(),
}) {
  const proof = source?.sameDomesticFormula;
  const prior = reports.get(product.id);
  if (!proof || verified[product.id] || archive[product.id]?.latestRecheck ||
      prior?.failureReason || prior?.formulaChanged === true ||
      source.sourceMarket !== "KR" || (product.sourceMarket && product.sourceMarket !== "KR") ||
      !product.brand || product.brand !== source.brand || product.category !== source.category ||
      product.name !== source.name || product.listingUrl !== source.listingUrl ||
      proof.offerOfficialUrl !== source.officialUrl ||
      proof.offerVolume !== (product.volume ?? null) || getAdultFacialScopeIssue(product) ||
      !isPublicEvidenceUrl(product.listingUrl) || !isPublicEvidenceUrl(source.officialUrl) ||
      !isPublicEvidenceUrl(source.identityReference)) return null;

  const canonical = lookupById.get(proof.lookupId);
  const saved = verified[proof.lookupId];
  if (!canonical || canonical.id === product.id || canonical.brand !== product.brand ||
      canonical.category !== product.category || (canonical.sourceMarket && canonical.sourceMarket !== "KR") ||
      discontinued.has(canonical.id) || canonical.availabilityReason?.startsWith("official_discontinued") ||
      getAdultFacialScopeIssue(canonical) ||
      saved?.category !== product.category || !exactSaved(canonical, saved) ||
      !isPublicEvidenceUrl(saved.sourceUrl) || typeof proof.domesticVersion !== "string" || !proof.domesticVersion.trim() ||
      proof.referenceOfficialUrl !== saved.sourceUrl || proof.ingredientHash !== formulaHash(saved.ingredients)) return null;

  const confirmedAt = Date.parse(proof.checkedAt);
  const publishedAt = Date.parse(saved.checkedAt);
  if (!Number.isFinite(confirmedAt) || confirmedAt > now || now - confirmedAt > 90 * 86400000 ||
      publishedAt > now || now - publishedAt > 90 * 86400000) return null;
  const canonicalHold = archive[canonical.id]?.latestRecheck;
  const canonicalProbe = reports.get(canonical.id);
  if ((canonicalHold && !(Date.parse(canonicalHold.attemptedAt) < publishedAt)) ||
      ((canonicalProbe?.failureReason || canonicalProbe?.formulaChanged === true) &&
        !(Date.parse(canonicalProbe.attemptedAt) < publishedAt))) return null;

  const references = proof.evidenceUrls;
  if (!Array.isArray(references) || !references.length || !references.every(isPublicEvidenceUrl)) return null;
  if (proof.basis === "manufacturer_confirms_same_domestic_formula") {
    if (references.length !== 1) return null;
  } else if (proof.basis === "reviewed_full_declarations_with_shared_version_reference") {
    if (!isPublicEvidenceUrl(proof.versionReference) || new Set(references).size < 2) return null;
  } else {
    return null;
  }

  return {
    name: product.name,
    volume: product.volume ?? null,
    listingUrl: product.listingUrl,
    officialUrl: source.officialUrl,
    status: "reviewed_same_domestic_formula_evidence_available",
    formulaEvidenceReference: {
      lookupId: canonical.id,
      domesticVersion: proof.domesticVersion,
      ingredientHash: proof.ingredientHash,
      checkedAt: proof.checkedAt,
      basis: proof.basis,
      evidenceUrls: references,
      ...(isPublicEvidenceUrl(proof.versionReference) && { versionReference: proof.versionReference }),
    },
  };
}
