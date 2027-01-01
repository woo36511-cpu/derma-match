import { createHash } from "node:crypto";

export const formulaHash = ingredients => Array.isArray(ingredients) && ingredients.length
  ? createHash("sha256").update(JSON.stringify(ingredients)).digest("hex") : null;
const labels = /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
export function declarationEvidence(fields) {
  const values = new Set([...fields].filter(([key]) => labels.test(key)).flatMap(([, set]) => [...set]));
  if (values.size > 1) return { declarationState: "conflicting" };
  if (!values.size || ![...values][0]) return { declarationState: "absent" };
  const raw = [...values][0];
  const parts = raw.split(/(?:(?<!\d),|,(?!\d))(?![^()]*\))/u).map(s => s.normalize("NFKC").replace(/\s+/gu, " ").trim());
  if (/주요성분|일부성분|상세페이지|별도표기|리뉴얼|및기타/u.test(raw.replace(/\s/gu, "")) ||
      parts.length < 5 || parts.length > 135 ||
      !parts.every(s => /^[\p{L}\p{N}()·+/.% -]{2,90}$/u.test(s.replace(/(?<=\d),(?=\d)/gu, ""))))
    return { declarationState: "unparseable" };
  return { declarationState: "single", observedIngredientHash: formulaHash(parts) };
}

export const hardReasons = new Set(["ingredient_declarations_conflicting", "identity_fields_conflicting",
  "identity_fields_mismatch", "ingredient_image_hash_changed", "formula_hash_changed"]);
export function safetyReason(review, saved) {
  if (!review) return null;
  if (review.declarationState === "conflicting") return "ingredient_declarations_conflicting";
  if (hardReasons.has(review.failureReason)) return review.failureReason;
  if (review.formulaChanged === true) return "formula_hash_changed";
  const prior = formulaHash(saved?.ingredients);
  const parsed = formulaHash(review.ingredients);
  const observed = review.observedIngredientHash;
  if (observed && parsed && observed !== parsed) return "ingredient_declarations_conflicting";
  return prior && [observed, parsed].some(hash => hash && hash !== prior) ? "formula_hash_changed" : null;
}
export function exactSaved(product, saved) {
  return saved?.name === product.name && saved.volume === product.volume &&
    saved.category === product.category && saved.sourceUrl === product.officialUrl &&
    Number.isFinite(Date.parse(saved.checkedAt)) && Array.isArray(saved.ingredients) && saved.ingredients.length > 0;
}
export function archivedBaseline(product, row) {
  const evidence = row?.versions?.[row.latestRecheck?.previousEvidenceHash]?.previousVerified;
  return exactSaved(product, evidence) ? evidence : null;
}
// Evidence for re-review only. Do not use these observations to clear a hold or publish a formula.
export function identityFieldDiagnostics(fields, product, identity, normalizeVolume) {
  const summarize = (pattern, expected, canonicalize) => {
    const values = [...new Set([...fields].filter(([key]) => pattern.test(key)).flatMap(([, set]) => [...set]))];
    return {
      count: values.length,
      values: values.slice(0, 8).map(value => String(value).slice(0, 180)),
      truncated: values.length > 8 || values.some(value => String(value).length > 180),
      allMatchExpected: values.length > 0 && Boolean(canonicalize(expected)) &&
        values.every(value => canonicalize(value) === canonicalize(expected)),
    };
  };
  return {
    names: summarize(/^(제품명|상품명)$/u, product.name, identity),
    volumes: summarize(/^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u, product.volume, normalizeVolume),
  };
}

export function latestAttemptEvidence(result) {
  const parsedHash = formulaHash(result.ingredients);
  const validCandidate = result.status === "formula_analysis_ready_for_review" &&
    parsedHash !== null && result.hash === parsedHash &&
    result.declarationState === "single" && result.observedIngredientHash === parsedHash &&
    result.formulaChanged !== true;
  return {
    lastAttemptEvidence: {
      declarationState: result.declarationState ?? null,
      observedIngredientHash: result.observedIngredientHash ?? null,
      verifiedCandidateHash: validCandidate ? parsedHash : null,
      formulaChanged: result.formulaChanged === true,
      identityDiagnostic: result.identityDiagnostic ?? null,
    },
  };
}

export function retainHardHold(previous, result, identity, attemptedAt, saved) {
  const reason = safetyReason(previous, saved);
  const holdTime = Date.parse(previous?.unresolvedSince ?? previous?.attemptedAt);
  if (!reason || previous.name !== identity.name || previous.volume !== identity.volume ||
      previous.officialUrl !== identity.officialUrl ||
      (Number.isFinite(holdTime) && Date.parse(saved?.checkedAt) > holdTime) ||
      safetyReason(result, saved)) return result;
  return { ...previous, status: "full_formula_or_identity_unconfirmed", failureReason: reason,
    retryAction: "reverify_current_label", ingredients: undefined, hash: undefined,
    unresolvedSince: previous.unresolvedSince ?? previous.attemptedAt,
    lastAttemptStatus: result.status, lastAttemptFailureReason: result.failureReason ?? null, lastAttemptAt: attemptedAt,
    ...latestAttemptEvidence(result) };
}
