import { declarationEvidence, identityFieldDiagnostics } from "../formula-review-safety.mjs";
import { normalizeOfficialOfferVolume } from "../watch-roundlab-catalog.mjs";
import { extractOfficialFormula } from "../../server/officialCosmetics.mjs";
import { descendants } from "./dom.mjs";
import { reviewedOfficialOfferFields } from "./officialOffer.mjs";
import { kopherReviewedFields } from "./kopher.mjs";
import { natureRepublicPopupFields } from "./natureRepublic.mjs";
import { puritoReviewedFields, toun28ReviewedFields, tirtirReviewedFields } from "./statutory.mjs";
import { ultraVFields } from "./ultraV.mjs";
import { iopeReviewedListedFields, irecipeFields, papaRecipeReviewedFields, reviewedDuplicateIdentityFields } from "./identities.mjs";
import { arenciaProductFields, aprilskinPopupFields, carenologyProductFields, skinHouseProductFields, leadersProductFields } from "./layouts.mjs";

export function unresolvedFormula(reason, retryAction) {
  return { status: "full_formula_or_identity_unconfirmed", failureReason: reason, retryAction };
}

// Preserve the existing order of diagnostic precedence. Only TOUN28 used the
// normal table fallback after a failed reviewed-panel match.
const readers = new Map([
  ["phymongsheOffer", reviewedOfficialOfferFields], ["wellageOffer", reviewedOfficialOfferFields],
  ["kopher", kopherReviewedFields], ["natureRepublic", natureRepublicPopupFields],
  ["purito", puritoReviewedFields], ["toun28", toun28ReviewedFields],
  ["tirtir", tirtirReviewedFields], ["ultraV", ultraVFields],
]);
const conflict = () => unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations");
const brandFailure = () => unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "inspect_brand_parser_and_exact_sku");

function resolve({ html, document, standardFields, rule }, product, identity) {
  const kind = rule?.adapter;
  const read = readers.get(kind);
  const match = read?.(document, product, standardFields, rule);
  if (match?.conflict) return { ...conflict(), declarationState: "conflicting" };
  let fields = match?.fields ?? standardFields;
  const standardEvidence = declarationEvidence(fields);
  if (read && !match?.fields && kind !== "toun28" &&
      (kind === "purito" || kind === "natureRepublic" || standardEvidence.declarationState !== "conflicting")) {
    const failure = kind === "natureRepublic" ? brandFailure() : unresolvedFormula("identity_fields_mismatch", "reverify_current_label");
    return { ...failure, ...standardEvidence,
      identityDiagnostic: identityFieldDiagnostics(standardFields, product, identity, normalizeOfficialOfferVolume) };
  }
  if (standardEvidence.declarationState === "conflicting") return { ...conflict(), ...standardEvidence };

  if (kind === "duplicate") fields = reviewedDuplicateIdentityFields(product, fields, identity, rule);
  if (kind === "papaRecipe" && product.brand === "파파레서피") fields = papaRecipeReviewedFields(product, identity, fields, rule);
  if (kind === "irecipe" && product.brand === "아이레시피") fields = irecipeFields(document, product, standardFields, rule);
  if (kind === "iope" && product.brand === "아이오페") fields = iopeReviewedListedFields(document, product, standardFields, rule);

  // Whitespace repair requires the entire ordered declaration, including punctuation.
  if (kind === "numbuzin" && product.brand === "넘버즈인" && product.category === rule.category &&
      product.volume === rule.volume && product.officialUrl === rule.url) {
    const { expected } = rule;
    const declarations = [...standardFields].filter(([key]) =>
      /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u.test(key));
    const compact = value => value.normalize("NFKC").replace(/[\s\u200b]/gu, "");
    if (declarations.length === 1 && declarations[0][1].size === 1 &&
        compact([...declarations[0][1]][0]) === compact(expected.join(","))) {
      fields = new Map(standardFields);
      fields.set(declarations[0][0], new Set([expected.join(", ")]));
    } else {
      // A more permissive delimiter parser must not bypass this SKU-specific exact declaration guard.
      return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "reverify_current_label"), ...standardEvidence };
    }
  }
  if (kind === "anua" && product.brand === "아누아" && product.category === rule.category &&
      product.volume === rule.volume && product.officialUrl === rule.url &&
      standardEvidence.declarationState === "absent" &&
      ![...standardFields.keys()].some(key => /^(제품명|상품명|(?:내용물의)?(?:용량|중량|용량또는중량|용량및중량))$/u.test(key))) {
    const extracted = extractOfficialFormula(html, { ...product, key: identity(product.name), amount: product.volume }, product.officialUrl);
    if (extracted) {
      const ingredients = extracted.ingredients.map(value => {
        const ingredient = value.replace(/(?<=\p{Script=Hangul})\s+(?=\p{Script=Hangul})/gu, "");
        return ingredient === rule.spelling[0] ? rule.spelling[1] : ingredient;
      });
      fields = new Map(standardFields);
      fields.set("제품명", new Set([extracted.name]));
      fields.set("용량", new Set([extracted.volume]));
      fields.set("전성분", new Set([ingredients.join(", ")]));
    }
  }
  if (product.brand === "에이프릴스킨") fields = aprilskinPopupFields(document, product, identity, standardFields) ?? standardFields;
  if (product.brand === "더스킨하우스") fields = skinHouseProductFields(document, product, identity, standardFields, rule);
  if (product.brand === "케어놀로지") fields = carenologyProductFields(document, product, identity, standardFields);
  if (product.brand === "리더스코스메틱") fields = leadersProductFields(document, product, identity, standardFields);
  if (product.brand === "아렌시아" && product.id.startsWith("listed:") && standardEvidence.declarationState === "absent") {
    fields = arenciaProductFields(document, product, identity, standardFields) ?? standardFields;
  }
  if (!fields) return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "inspect_brand_parser_and_exact_sku"), ...standardEvidence };
  // An unreadable Aprilskin popup is not proof that no declaration exists.
  if (product.brand === "에이프릴스킨" && fields === standardFields) {
    const nodes = [...descendants(document)];
    const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
    const popups = nodes.filter(node => attr(node, "id") === "cpopBody1");
    const bodies = popups.flatMap(node => [...descendants(node)].filter(child =>
      attr(child, "class")?.split(/\s+/u).includes("depContent")));
    const disclosures = bodies.map(node => [...descendants(node)].filter(child => child.nodeName === "#text")
      .map(child => child.value).join("").normalize("NFKC").replace(/\s+/gu, " ").trim()).filter(Boolean);
    const combined = new Map(standardFields);
    combined.set("전성분", new Set([...(standardFields.get("전성분") ?? []), ...disclosures]));
    const combinedEvidence = declarationEvidence(combined);
    if (combinedEvidence.declarationState === "conflicting")
      return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), ...combinedEvidence };
    if (popups.length) return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "inspect_brand_parser_and_exact_sku"),
      declarationState: combinedEvidence.declarationState === "absent" ? "unparseable" : combinedEvidence.declarationState,
      observedIngredientHash: combinedEvidence.observedIngredientHash };
  }
  return { fields, observed: fields === (match?.fields ?? standardFields) ? standardEvidence : declarationEvidence(fields) };
}

export function resolveFields(context, product, identity) {
  const result = resolve(context, product, identity);
  return result.fields ? result : { failure: result };
}
