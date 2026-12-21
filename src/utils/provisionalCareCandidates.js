import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { isDiscontinued } from "./discontinuedProducts";
import qualificationEvidenceBlocker from "./qualificationEvidenceBlocker";
import qualificationAvailabilityBlocked from "./qualificationAvailabilityBlocked";

// Pilot only: do not convert this result to an approved ProductCard or to a routine slot.
// A short list of conservative screening exclusions is not a safety certification.
const caution = /향료|fragrance|parfum|리모넨|리날룰|limonene|linalool|에탄올|변성알코올|alcohol denat|레티놀|레티날|레틴알|retinol|retinal|retinoid|하이드록시피나콜론레티노에이트|살리실|salicyl|글라이콜릭애씨드|glycolic acid|락틱애씨드|lactic acid|만델릭|mandelic|글루코노락톤|gluconolactone|벤조일퍼옥사이드|benzoyl peroxide|트라넥사믹|tranexamic|알파-알부틴|alpha-arbutin|아스코빅애씨드|ascorbic acid|석시닉애씨드|4-터피네올|(?:라벤더|페퍼민트|베르가모트|레몬껍질|오렌지껍질|티트리|lavender|peppermint|bergamot|tea tree).*(?:오일|oil)/i;
const humectant = /^(글리세린|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드)$/u;
const emollient = /^(스쿠알란|미네랄오일|카프릴릭\/카프릭트라이글리세라이드|세테아릴알코올|망고씨버터)$/u;
const exactIngredient = s => s.normalize("NFKC").trim().replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,"");
const slots={cleanser:"cleanser",toner:"toner",serum:"serum",moisturizer:"cream",sunscreen:"sunscreen"};
const slotAllowed=(context,slot,retained=[],reviews={})=>!context.suppressedSlots?.has(slot) &&
  (!context.requestedSlots?.length || context.requestedSlots.includes(slot)) &&
  !retained.some(p=>(slots[p.category]??p.category)===slot) && !reviews[slot]?.items?.length && !reviews[slot]?.irritation;
const band=level=>level<=4?"dry":level<=6?"balanced":"oily";
// Reviewed, privacy-screened subjective aggregate only. Never qualifies an unverified product.
// Counts and formula reference are required; shipped formula remains unverified.
export function getExperienceAdjustment(row, candidate, level, now=Date.now()) {
  if (!row || row.reviewStatus!=="reviewed" || row.scope!=="subjective_catalog_reference_only" ||
      row.lookupId!==candidate.id || row.formulaHash!==candidate.formulaHash ||
      row.volume!==candidate.volume || row.band!==band(level) ||
      !Number.isFinite(Date.parse(row.reviewedAt)) || Date.parse(row.reviewedAt)>now ||
      now-Date.parse(row.reviewedAt)>30*86400000) return 0;
  const signal=metric=>{
    const p=metric?.positive,n=metric?.negative;
    if (!Number.isSafeInteger(p)||!Number.isSafeInteger(n)||p<0||n<0||p+n<20) return 0;
    return (p-n)/(p+n+20); // shrink small samples
  };
  const weight=level<=4?0.75:level>=7?0.25:0.5;
  return 0.5*(weight*signal(row.moisturizingFeel)+(1-weight)*signal(row.lightweight));
}

export async function browserFingerprint(f) {
  if (typeof window === "undefined" || !window.crypto?.subtle || typeof TextEncoder === "undefined") return null;
  const bytes = new TextEncoder().encode(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients]));
  const digest = await window.crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}

export function canShowProvisional(context, level) {
  if (!context || context.isSensitive !== false || !Number.isFinite(level) || level < 1 || level > 10 ||
      context.irritated?.length || context.reactionProductId != null || context.reactionIngredientFamilies?.length ||
      context.uncertainActives?.length ||
      !Object.values(slots).some(slot=>slotAllowed(context,slot)) ||
      !["normal","flakes"].includes(context.observedSkin?.surfaceObservation)) return false;
  if ((context.careNeeds?.inflammationCareNeed ?? 0) > 0 || (context.careNeeds?.soothingNeed ?? 0) >= 8 ||
      context.currentFamilies?.some(x=>["unknown","acid","retinoid","benzoyl","medicine"].includes(x))) return false;
  return true;
}

export async function findProvisionalCareCandidates({listings, formulas, approvals, evidence, context, level, retained=[], slotReviews={}, experience=[], loadExperience, skinProfile, fingerprint=browserFingerprint, now=Date.now()}) {
  if (!canShowProvisional(context,level)) return [];
  const excluded = new Set((listings.discontinued ?? []).map(x=>x.id));
  // Include existing held profiles in the exclusion set. No bypass of recheck_hold.
  const approved = new Set(approvals.map(x=>x.lookupId));
  const knownIds = new Set([...Object.keys(evidence)]);
  const results = await Promise.all(listings.products.filter(p=>knownIds.has(p.id)).map(async p=>{
    const f=formulas[p.id], e=evidence[p.id];
    if (!f || !e || e.lookupId!==p.id || approved.has(p.id) || excluded.has(p.id) ||
        qualificationAvailabilityBlocked(p,e) || qualificationEvidenceBlocker(e) || isDiscontinued(p) || getAdultFacialScopeIssue(p) ||
        (p.sourceMarket && p.sourceMarket!=="KR") || !Object.hasOwn(slots,p.category) || !slotAllowed(context,slots[p.category],retained,slotReviews) ||
        context.ownedProductIds?.has(p.id) || context.personalProductFeedback?.avoided?.has(p.id) ||
        p.name!==f.name || p.category!==f.category || p.volume!==f.volume || p.officialUrl!==f.sourceUrl ||
        !/^https:\/\//.test(f.sourceUrl) || !Array.isArray(f.ingredients) || f.ingredients.length<5 ||
        f.ingredients.some(i=>typeof i!=="string" || !i.trim() || caution.test(i)) ||
        !Number.isFinite(Date.parse(f.checkedAt)) || now-Date.parse(f.checkedAt)>90*86400000 || Date.parse(f.checkedAt)>now+300000 ||
        /패드|마스크|필링|스크럽|포어|각질|미백|레티|peel|scrub|pore|mask/i.test(p.name)) return null;
    if (!/^[a-f0-9]{64}$/.test(e.formulaHash) || e.formulaHash!==await fingerprint(f)) return null;
    const get=key=>{
      const x=e.facts?.[key];
      return x?.sourceUrl===f.sourceUrl && x?.sourceType==="official_domestic_product_page" && x.verification==="reviewed" &&
        typeof x.quote==="string" && x.quote.trim() && Number.isFinite(Date.parse(x.checkedAt)) &&
        Date.parse(x.checkedAt)<=now+300000 && now-Date.parse(x.checkedAt)<=90*86400000 ? x.value : null;
    };
    const directions=get("useDirections");
    if (get("facialUse")!=="face" || typeof directions!=="string" || !directions.trim()) return null;
    const role=get("role");
    if (p.category==="cleanser" && (role!=="cleansing" || !/헹구|씻어|rinse/i.test(directions))) return null;
    const sun=get("sunProtection");
    if (p.category==="sunscreen" && (role!=="uv_protection" || !/^(?:[1-9]|[1-4]\d|50\+?)$/.test(sun?.spf??"") || !/^\+{1,4}$/.test(sun?.pa??""))) return null;
    const ingredients=f.ingredients.map(exactIngredient);
    const moisturizingIngredients=[...new Set(ingredients.filter(i=>humectant.test(i)||emollient.test(i)))];
    if (["toner","serum","moisturizer"].includes(p.category) && (f.hydrationSignal!==true || !ingredients.some(i=>humectant.test(i)) || (p.category==="moisturizer" && !ingredients.some(i=>emollient.test(i))))) return null;
    // No presumed lightweight finish in oily skin: require explicit reviewed texture.
    if (level>=7 && ["toner","serum","moisturizer"].includes(p.category) && get("texture")!=="light") return null;
    return {id:p.id,name:p.name,volume:p.volume,officialUrl:p.officialUrl,directions,moisturizingIngredients,
      category:p.category,slot:slots[p.category],sunProtection:p.category==="sunscreen"?sun:null,
      formulaHash:e.formulaHash,formulaCheckedAt:f.checkedAt,grade:"C",approvalEffect:"none",hydrationLevel:null,texture:null,sensitivitySafe:false};
  }));
  // Stable ordering, no fabricated texture, hydration level, efficacy, or irritation score.
  const valid=results.filter(Boolean);
  let live=[];
  if (typeof loadExperience==="function" && valid.length) {
    try { live=await loadExperience(valid.map(p=>p.id)); } catch { live=[]; }
  }
  const candidates=valid.map(p=>{
    const matched=experience.filter(x=>x.lookupId===p.id && x.band===band(level));
    const reviewed=matched.length===1?getExperienceAdjustment(matched[0],p,level,now):0;
    const collected=getCollectedExperienceAdjustment(live,p,skinProfile,level,now);
    return {...p,experienceAdjustment:collected!==0?collected:reviewed};
  });
  return Object.values(slots).flatMap(slot=>candidates.filter(p=>p.slot===slot).sort((a,b)=>b.experienceAdjustment-a.experienceAdjustment||a.id.localeCompare(b.id)).slice(0,3));
}

export function getCollectedExperienceAdjustment(rows,p,skinProfile,level,now=Date.now()) {
  const dry=skinProfile?.skinState?.dryness,oil=skinProfile?.skinState?.oiliness;
  const version=skinProfile?.measurementVersion ?? "survey-8-axis-v1";
  if (!Number.isFinite(dry)||!Number.isFinite(oil)||dry<0||dry>10||oil<0||oil>10||!Array.isArray(rows)) return 0;
  const delta=Math.round(dry)-Math.round(oil);
  const b=delta>=3?"dry":delta<=-3?"oily":"balanced";
  const matches=rows.filter(r=>r.product_id===p.id && r.volume===p.volume && r.category===p.category &&
    r.catalog_formula_hash===p.formulaHash && Number.isFinite(Date.parse(r.catalog_formula_checked_at)) &&
    Date.parse(r.catalog_formula_checked_at)===Date.parse(p.formulaCheckedAt) &&
    r.measurement_version===version && r.skin_band===b &&
    Number.isFinite(Date.parse(r.refreshed_at)) && Date.parse(r.refreshed_at)<=now &&
    now-Date.parse(r.refreshed_at)<=2*3600000);
  if(matches.length!==1)return 0;
  const r=matches[0];
  if(![r.moisture_signal,r.light_signal,r.rinse_signal].every(v=>[-1,0,1].includes(v)))return 0;
  const moistureWeight=level<=4?0.75:level>=7?0.25:0.5;
  return p.category==="cleanser"?0.25*(0.6*r.rinse_signal+0.4*r.moisture_signal):
    0.25*(moistureWeight*r.moisture_signal+(1-moistureWeight)*r.light_signal);
}
