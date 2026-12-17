export const MIN_ACCOUNTS = 20;
export const FIELDS = {moisturizingFeel:"moisture", lightweight:"light", tightness:"rinse"};
export const encodeRating = value => value === "1" ? 1 : value === "-1" ? -1 : value === "0" ? 0 : null;
export function classifyInternal(n, mean) {
  if (!Number.isSafeInteger(n) || n < 0) return "unknown";
  if (n === 0) return "unmeasured";
  if (n < MIN_ACCOUNTS) return "insufficient";
  if (!Number.isFinite(mean) || Math.abs(mean)>1) return "unknown";
  return mean >= .3 ? "positive" : mean <= -.3 ? "negative" : "neutral";
}
export function fieldsFor(category) {
  return category === "cleanser" ? ["tightness","moisturizingFeel","lightweight"] : ["moisturizingFeel","lightweight"];
}
const validAxis = x => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 10;
const validDate = x => Number.isFinite(Date.parse(x));
export function matchCoverage(rows, p, profile, now=Date.now()) {
  const {dryness:d, oiliness:o} = profile?.skinState ?? {};
  if (!Array.isArray(rows) || !p || !validAxis(d) || !validAxis(o) ||
      !/^[a-f0-9]{64}$/.test(p.formulaHash ?? "") || !validDate(p.formulaCheckedAt)) return null;
  const delta=Math.round(d)-Math.round(o);
  const band=delta>=3?"dry":delta<=-3?"oily":"balanced";
  const version=profile.measurementVersion ?? "survey-8-axis-v1";
  const matches=rows.filter(r=>r.product_id===p.id && r.volume===p.volume && r.category===p.category &&
    r.catalog_formula_hash===p.formulaHash && validDate(r.catalog_formula_checked_at) &&
    Date.parse(r.catalog_formula_checked_at)===Date.parse(p.formulaCheckedAt) &&
    r.measurement_version===version && r.skin_band===band && validDate(r.refreshed_at) &&
    Date.parse(r.refreshed_at)<=now && now-Date.parse(r.refreshed_at)<=2*3600000);
  return matches.length===1?matches[0]:null;
}
export function metricCoverage(row, field) {
  const prefix=FIELDS[field];
  if (!prefix || (field==="tightness" && row?.category!=="cleanser")) return {state:"unknown",signal:0,covered:false};
  const value=row?.[`${prefix}_signal`];
  if (row?.[`${prefix}_covered`]!==true || ![-1,0,1].includes(value)) return {state:"unknown",signal:0,covered:false};
  return {state:value===1?"positive":value===-1?"negative":"neutral",signal:value,covered:true};
}
export function collectedFit(rows,p,profile,level,now=Date.now()) {
  if (!p || !Number.isFinite(level) || level<1 || level>10) return {score:0,hasCoverage:false};
  const r=matchCoverage(rows,p,profile,now);
  // Reject malformed signals in otherwise matched rows, preserving the previous contract.
  if (r && ![r.moisture_signal,r.light_signal,r.rinse_signal].every(v=>[-1,0,1].includes(v))) return {score:0,hasCoverage:false};
  const m=metricCoverage(r,"moisturizingFeel"), l=metricCoverage(r,"lightweight"), t=metricCoverage(r,"tightness");
  const w=level<=4?.75:level>=7?.25:.5;
  return p.category==="cleanser"
    ? {score:.25*(.6*t.signal+.4*m.signal),hasCoverage:t.covered||m.covered}
    : {score:.25*(w*m.signal+(1-w)*l.signal),hasCoverage:m.covered||l.covered};
}
export function chooseCollectedOrReviewed(collected,reviewed) {
  return collected.hasCoverage ? collected.score : reviewed;
}
// No public distinction between zero and 1–19 accounts.
export function prioritizeCoverage(plan,row,category) {
  const allowed=fieldsFor(category);
  const order=[...new Set([...(plan?.order??[]).filter(x=>allowed.includes(x)),...allowed])];
  const priority=order.filter(f=>!metricCoverage(row,f).covered);
  return {...plan,order:[...priority,...order.filter(f=>!priority.includes(f))],priority};
}
