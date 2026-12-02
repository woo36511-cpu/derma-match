import { getSupabaseClient } from "./supabaseClient";
import { normalizeSkinState, SKIN_MEASUREMENT_VERSION } from "../utils/skinStateMeasurement";

const rating = value => value === "1" ? 1 : value === "-1" ? -1 : null;

export async function isProductExperienceAvailable() {
  const client = getSupabaseClient();
  if (!client) return false;
  const { error, status } = await client.from("recheck_product_experiences").select("product_id", { head: true }).limit(1);
  // PostgREST's client can normalize an empty 404 HEAD response to 204.
  return !error && (status === 200 || status === 206);
}

export async function saveProductExperiences(userId, responses, skinProfile) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { dryness, oiliness } = normalizeSkinState(skinProfile?.skinState);
  const { error } = await client.rpc("save_product_experiences", {
    p_user_id: userId,
    p_responses: responses.map(({ product, answer }) => ({
      product_id: product.id,
      category: product.category,
      volume: product.volume,
      catalog_formula_checked_at: product.catalogFormulaCheckedAt,
      purchase_source: answer.purchaseSource,
      lightweight: rating(answer.lightweight),
      moisturizing_feel: rating(answer.moisturizingFeel),
      tightness: product.category === "cleanser" ? rating(answer.tightness) : null,
    })),
    p_dryness: dryness === null ? null : Math.round(dryness),
    p_oiliness: oiliness === null ? null : Math.round(oiliness),
    p_skin_measurement_version: dryness === null && oiliness === null
      ? null : skinProfile?.measurementVersion ?? SKIN_MEASUREMENT_VERSION,
    p_consent_version: "product-experience-v1",
  });
  return !error;
}

export async function withdrawProductExperiences(userId) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { error } = await client.rpc("withdraw_product_experiences", { p_user_id: userId });
  return !error;
}
