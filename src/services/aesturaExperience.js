import { getSupabaseClient } from "./supabaseClient";
import { normalizeSkinState, SKIN_MEASUREMENT_VERSION } from "../utils/skinStateMeasurement";

const table = "aestura_experience_pilot";
const rating = value => value === "" ? null : Number(value);

export async function saveAesturaExperience(userId, draft, skinProfile) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { dryness, oiliness } = normalizeSkinState(skinProfile?.skinState);
  const measurement = dryness === null && oiliness === null
    ? null
    : skinProfile?.measurementVersion ?? SKIN_MEASUREMENT_VERSION;
  const { error } = await client.rpc("save_aestura_experience", {
    p_user_id: userId,
    p_purchase_source: draft.purchaseSource,
    p_lightweight: rating(draft.lightweight),
    p_moisturizing_feel: rating(draft.moisturizingFeel),
    p_tightness: rating(draft.tightness),
    p_dryness: dryness === null ? null : Math.round(dryness),
    p_oiliness: oiliness === null ? null : Math.round(oiliness),
    p_skin_measurement_version: measurement,
    p_consent_version: "aestura-experience-v2",
  });
  return !error;
}

export async function withdrawAesturaExperience(userId) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { error } = await client.from(table).delete().eq("user_id", userId);
  return !error;
}
