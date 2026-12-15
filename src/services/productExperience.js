import { isExperienceReferenceId } from "../utils/productExperienceIdentity";
import { browserFingerprint } from "../utils/provisionalCareCandidates";
import { getSupabaseClient } from "./supabaseClient";
import { normalizeSkinState, SKIN_MEASUREMENT_VERSION } from "../utils/skinStateMeasurement";

import { encodeRating as rating } from "../utils/experienceCoverage";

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
  const payload=await Promise.all(responses.map(async ({product,answer})=>({
    product_id:product.experienceLookupId ?? product.id, category:product.category, volume:product.volume,
    catalog_formula_checked_at:product.catalogFormulaCheckedAt,
    catalog_formula_hash:product.catalogFormula ? await browserFingerprint(product.catalogFormula).catch(()=>null) : null,
    purchase_source:answer.purchaseSource, lightweight:rating(answer.lightweight), moisturizing_feel:rating(answer.moisturizingFeel),
    tightness:product.category==="cleanser"?rating(answer.tightness):null,
  })));
  const { error } = await client.rpc("save_product_experiences_v2", {
    p_user_id: userId,
    p_responses: payload,
    p_dryness: dryness === null ? null : Math.round(dryness),
    p_oiliness: oiliness === null ? null : Math.round(oiliness),
    p_skin_measurement_version: dryness === null && oiliness === null
      ? null : skinProfile?.measurementVersion ?? SKIN_MEASUREMENT_VERSION,
  });
  return !error;
}

export async function withdrawProductExperiences(userId) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { error } = await client.rpc("withdraw_product_experiences", { p_user_id: userId });
  return !error;
}

export async function loadProductExperienceFit(ids) {
  const client=getSupabaseClient();
  if(!client || !Array.isArray(ids))return [];
  const unique=[...new Set(ids.filter(isExperienceReferenceId))];
  const output=[];
  for(let i=0;i<unique.length;i+=25){
    const {data,error}=await client.from("product_experience_fit")
      .select("product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,measurement_version,skin_band,moisture_signal,light_signal,rinse_signal,refreshed_at,moisture_covered,light_covered,rinse_covered")
      .in("product_id",unique.slice(i,i+25)).limit(1000);
    if(error || !Array.isArray(data))return [];
    output.push(...data);
  }
  return output;
}
