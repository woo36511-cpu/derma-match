import { getSupabaseClient } from "./supabaseClient";

const table = "aestura_experience_pilot";
const rating = value => value === "" ? null : Number(value);

export async function saveAesturaExperience(userId, draft) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { error } = await client.rpc("save_aestura_experience", {
    p_user_id: userId,
    p_purchase_source: draft.purchaseSource,
    p_lightweight: rating(draft.lightweight),
    p_moisturizing_feel: rating(draft.moisturizingFeel),
    p_consent_version: "aestura-experience-v1",
  });
  return !error;
}

export async function withdrawAesturaExperience(userId) {
  const client = getSupabaseClient();
  if (!client) return false;
  const { error } = await client.from(table).delete().eq("user_id", userId);
  return !error;
}
