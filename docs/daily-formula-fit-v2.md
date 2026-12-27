# Daily formula fit v2
The existing daily minimum approval route already permits a reviewed current domestic
formula and ordinary product category without a manufacturer skin target, texture or
measured use feel. Do not confuse that eligibility with measured suitability.

This change affects comparison only. It retains all existing safety, identity, active-use,
formula freshness, scope, SPF/PA, experience privacy and approval checks. It does not
change records, product photos, clinical labels or historical composition percentiles.

- Use independently reported dryness, oiliness and dehydration axes, and reported T-zone
  oil distribution. Fall back to the legacy level if axes are unavailable. Thresholds
  (dryness/dehydration 4, oiliness 5) are internal routing heuristics, not clinical cutoffs.
- Formula direction uses recognized humectant, emollient, occlusive and lipid signals
  in the first eight labels as a coarse indication only. Label order does not establish
  concentration (including the domestic exception for ingredients at or below 1%).
  Mixed needs can match either hydration-forward or mixed hydration/lipid signals.
- Show the recognized ingredient groups separately from the predicted match, any
  amount explicitly appended to ingredient names, and unclassified label counts.
  Do not infer actual concentration, performance, finish, tolerability or efficacy.
  Additional exact hyaluronate names have documented humectant functions in COSMILE
  Europe; URLs are inline in the versioned implementation.
- Compare only within the already approved candidate pool: known descriptive
  preferences and caution sorting retain priority, followed by inferred direction and
  distinct goal coverage (primary concern first). Existing scored recommendations
  continue to use formula inference only for exact comparable verified ties.
- Rinse-off products expose composition clues only. No prediction of cleansing power,
  post-wash comfort, standalone or double cleansing suitability. UV protection remains
  separately verified by SPF/PA. No treatment claim or automatic special-active approval.
- No change to aggregation or consent; measured/experience evidence is separate.
  Future calibration should use formula-linked, consented experience with the existing
  minimum sample threshold, and distinguish unknown from measured neutral responses.

## Integration checks

The original questionnaire emits a combined skin type even when both
normalized axes are below the independent v2 thresholds. Preserve a legacy
combination or oily-with-dryness result without inferring a T-zone report.
Keep incomplete adaptive observations unconfirmed, including the level-5
placeholder. A brief wash-only response alone is insufficient to infer
ongoing dryness. Independently reported dehydration still counts.

The legacy routine builder does not pass troubleScore on its initial call.
Keep the strict guard. Do not substitute zero. The additional, confirmed
basic-care list receives a separate context and can reorder independently.
The survey label is not an aggregate key. Never change the experience band,
hash, consent, minimum sample, formula approval or product evidence from it.

## Requested goals and descriptive evidence

Keep niacinamide visible for the combined pattern in informationalMatches.
Only an explicit oiliness concern can add it as an oil-management goal to
supportMatches. A descriptive clue alone cannot qualify an established
product for tie-breaking. The separate cosmetic tone goal is unchanged.
Never derive product performance from label amounts. All measured values
on ingredient inference remain null. Survey feedback is self-reported.
