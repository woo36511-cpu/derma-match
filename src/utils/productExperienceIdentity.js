export const LOOKUP_EXPERIENCE_ID = /^lookup:[a-z0-9]+:[a-z0-9-]{1,120}$/;
export const LISTED_EXPERIENCE_ID = /^listed:[a-f0-9]{20,24}$/;

export function isExperienceReferenceId(id) {
  return typeof id === "string" && (LOOKUP_EXPERIENCE_ID.test(id) || LISTED_EXPERIENCE_ID.test(id));
}

// Prefer the existing lookup key only when every matching reference is identical.
// Do not combine historical observations across different keys or reviewed versions.
export function chooseExperienceReference(candidates) {
  if (candidates.length <= 1) return candidates[0] ?? null;
  const signature = ({formula:f}) => JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients,f.checkedAt]);
  if (new Set(candidates.map(signature)).size !== 1) return null;
  const legacy = candidates.filter(x => LOOKUP_EXPERIENCE_ID.test(x.id));
  return legacy.length === 1 ? legacy[0] : null;
}
