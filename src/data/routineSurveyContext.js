export const ROUTINE_INTAKE_VERSION = "routine-intake-v1";

export const requestedRoutineSlots = { cleanser: "세안제", toner: "토너", serum: "세럼", cream: "크림", sunscreen: "선크림" };
const slots = ["cleanser", "toner", "serum", "cream", "sunscreen"];
const isOneOf = (value, choices) => choices.includes(value);

// Keep the bands used by this survey, without storing another copy of product names.
export function readRoutineSurveyContext(value) {
  if (value?.version !== ROUTINE_INTAKE_VERSION || !isOneOf(value.use, ["yes", "no", "skip"])) return null;
  const context = { version: ROUTINE_INTAKE_VERSION, use: value.use };
  const requested = Array.isArray(value.requestedSlots) ? slots.filter(slot => value.requestedSlots.includes(slot)) : [];
  if (requested.length) context.requestedSlots = requested;
  if (value.use !== "yes") return context;
  if (isOneOf(value.routineScope, ["with_sunscreen", "without_sunscreen", "sunscreen_only"])) context.routineScope = value.routineScope;
  for (const slot of slots) {
    const row = value[slot];
    if (!row) continue;
    const bands = slot === "cleanser" ? ["comfort", "other", "unknown"] : ["light", "balanced", "higher_hydration", "unknown"];
    context[slot] = { band: isOneOf(row.band, bands) ? row.band : "unknown",
      ...(slot !== "cleanser" && row.allInOne === true && { allInOne: true }),
      ...(row.fullerFinish === true && { fullerFinish: true }),
      ...(slot !== "cleanser" && row.listedHumectants === true && { listedHumectants: true }),
      reaction: isOneOf(row.reaction, ["heavy", "wash_tight", "moisture_tight"]) ? row.reaction : null };
  }
  if (isOneOf(value.serumPreference, ["keep", "compare"])) context.serumPreference = value.serumPreference;
  return context;
}

export const hasMoistureSupport = context => [context?.toner, context?.serum, context?.cream].some(row => row?.band === "higher_hydration" || row?.listedHumectants);
export const hasPossibleCoating = context => [context?.toner, context?.serum, context?.cream, context?.sunscreen].some(row => row?.fullerFinish || row?.reaction === "heavy");
