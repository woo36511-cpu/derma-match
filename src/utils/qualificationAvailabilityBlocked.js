// Stock is not recommendation evidence. A confirmed discontinuation or an
// independent explicit catalogue exclusion still blocks eligibility.
const normalize = x => String(x ?? '').normalize('NFKC').trim().toLowerCase();
const discontinued = /^(?:official_discontinued(?:[_:-].*)?|discontinued|단종|공식 단종|단종 확인|공식 단종 확인)$/iu;
const stockReason = /^(?:stock_unknown|out_of_stock|sold_out|temporary_stockout|temporarily_unavailable|purchase_unconfirmed|availability_unconfirmed|품절|일시 품절|재고 미확인|구매 가능 여부 미확인)$/iu;

module.exports = function qualificationAvailabilityBlocked(listing, evidence) {
  const reason = normalize(listing?.availabilityReason);
  const observations = evidence?.observations ?? {};
  if (discontinued.test(reason) || listing?.discontinued === true ||
      discontinued.test(normalize(listing?.availabilityStatus))) return true;
  if (discontinued.test(normalize(observations.availabilityStatus)) ||
      discontinued.test(normalize(observations.availability)) ||
      discontinued.test(normalize(observations.availabilityNote))) return true;
  // A bare isAvailable flag or a stock-specific reason cannot establish a
  // discontinuation. Preserve unrelated explicit catalogue exclusions.
  return listing?.isAvailable === false && Boolean(reason) && !stockReason.test(reason);
};
