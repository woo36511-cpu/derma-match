// Internal assessment is not a manufacturer quote or clinical measurement.
 // The evidence envelope is already locked to lookupId and formulaHash.
const basisKeys = ['facialUse','useDirections','texture','role'];
function isReviewedInternalFit(item, hash) {
  return item?.sourceType === 'internal_conservative_assessment' &&
    item.verification === 'reviewed' && item.formulaHash === hash &&
    typeof item.rationale === 'string' && item.rationale.trim().length > 0 &&
    Array.isArray(item.basisFields) && basisKeys.every(k => item.basisFields.includes(k)) &&
    item.basisFields.every(k => basisKeys.includes(k)) &&
    typeof item.value === 'string' && typeof item.quote === 'string' && item.quote.trim().length > 0;
}
module.exports = isReviewedInternalFit;
