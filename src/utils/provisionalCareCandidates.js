import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { isDiscontinued } from "./discontinuedProducts";

// Pilot only: do not convert this result to an approved ProductCard or to a routine slot.
// A short list of conservative screening exclusions is not a safety certification.
const caution = /향료|fragrance|parfum|리모넨|리날룰|limonene|linalool|에탄올|변성알코올|alcohol denat|레티놀|레티날|레틴알|retinol|retinal|retinoid|하이드록시피나콜론레티노에이트|살리실|salicyl|글라이콜릭애씨드|glycolic acid|락틱애씨드|lactic acid|만델릭|mandelic|글루코노락톤|gluconolactone|벤조일퍼옥사이드|benzoyl peroxide|트라넥사믹|tranexamic|알파-알부틴|alpha-arbutin|아스코빅애씨드|ascorbic acid|석시닉애씨드|4-터피네올|(?:라벤더|페퍼민트|베르가모트|레몬껍질|오렌지껍질|티트리|lavender|peppermint|bergamot|tea tree).*(?:오일|oil)/i;
const humectant = /^(글리세린|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드)$/u;
const emollient = /^(스쿠알란|미네랄오일|카프릴릭\/카프릭트라이글리세라이드|세테아릴알코올|망고씨버터)$/u;
const exactIngredient = s => s.normalize("NFKC").trim().replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,"");
const unavailable = /sold\s*out|품절|단종|판매\s*중단/i;

export async function browserFingerprint(f) {
  if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") return null;
  const bytes = new TextEncoder().encode(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients]));
  const digest = await globalThis.crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}

export function canShowProvisional(context, level) {
  if (!context || context.isSensitive !== false || !Number.isFinite(level) || level < 1 || level > 4 ||
      context.irritated?.length || context.reactionProductId != null || context.reactionIngredientFamilies?.length ||
      context.uncertainActives?.length || context.suppressedSlots?.has("cream") ||
      (context.requestedSlots?.length && !context.requestedSlots.includes("cream")) ||
      !["normal","flakes"].includes(context.observedSkin?.surfaceObservation)) return false;
  if ((context.careNeeds?.inflammationCareNeed ?? 0) > 0 || (context.careNeeds?.soothingNeed ?? 0) >= 8 ||
      context.currentFamilies?.some(x=>["unknown","acid","retinoid","benzoyl","medicine"].includes(x))) return false;
  return true;
}

export async function findProvisionalCareCandidates({listings, formulas, approvals, evidence, context, level, retained=[], slotReviews={}, fingerprint=browserFingerprint, now=Date.now()}) {
  if (!canShowProvisional(context,level) || retained.some(p=>["cream","moisturizer"].includes(p.category)) || slotReviews.cream?.items?.length || slotReviews.cream?.irritation) return [];
  const excluded = new Set((listings.discontinued ?? []).map(x=>x.id));
  // Include existing held profiles in the exclusion set. No bypass of recheck_hold.
  const approved = new Set(approvals.map(x=>x.lookupId));
  const knownIds = new Set([...Object.keys(evidence)]);
  const results = await Promise.all(listings.products.filter(p=>knownIds.has(p.id)).map(async p=>{
    const f=formulas[p.id], e=evidence[p.id];
    if (!f || !e || e.lookupId!==p.id || approved.has(p.id) || excluded.has(p.id) ||
        p.isAvailable===false || isDiscontinued(p) || getAdultFacialScopeIssue(p) ||
        p.sourceMarket && p.sourceMarket!=="KR" || p.category!=="moisturizer" ||
        context.ownedProductIds?.has(p.id) || context.personalProductFeedback?.avoided?.has(p.id) ||
        p.name!==f.name || p.category!==f.category || p.volume!==f.volume || p.officialUrl!==f.sourceUrl ||
        !/^https:\/\//.test(f.sourceUrl) || !Array.isArray(f.ingredients) || f.ingredients.length<5 ||
        f.ingredients.some(i=>typeof i!=="string" || !i.trim() || caution.test(i)) ||
        !Number.isFinite(Date.parse(f.checkedAt)) || now-Date.parse(f.checkedAt)>90*86400000 || Date.parse(f.checkedAt)>now+300000 ||
        unavailable.test(String(e.observations?.availability ?? "")) ||
        /패드|마스크|필링|스크럽|포어|각질|미백|레티|peel|scrub|pore|mask/i.test(p.name)) return null;
    if (!/^[a-f0-9]{64}$/.test(e.formulaHash) || e.formulaHash!==await fingerprint(f)) return null;
    const get=key=>{
      const x=e.facts?.[key];
      return x?.sourceUrl===f.sourceUrl && x?.sourceType==="official_domestic_product_page" && x.verification==="reviewed" &&
        typeof x.quote==="string" && x.quote.trim() && Number.isFinite(Date.parse(x.checkedAt)) &&
        Date.parse(x.checkedAt)<=now+300000 && now-Date.parse(x.checkedAt)<=90*86400000 ? x.value : null;
    };
    const directions=get("useDirections");
    if (get("facialUse")!=="face" || typeof directions!=="string" || !directions.trim() || f.hydrationSignal!==true) return null;
    const ingredients=f.ingredients.map(exactIngredient);
    const moisturizingIngredients=[...new Set(ingredients.filter(i=>humectant.test(i)||emollient.test(i)))];
    if (!ingredients.some(i=>humectant.test(i)) || !ingredients.some(i=>emollient.test(i))) return null;
    return {id:p.id,name:p.name,volume:p.volume,officialUrl:p.officialUrl,directions,moisturizingIngredients,
      formulaHash:e.formulaHash,grade:"C",approvalEffect:"none",hydrationLevel:null,texture:null,sensitivitySafe:false};
  }));
  // Stable ordering, no fabricated texture, hydration level, efficacy, or irritation score.
  return results.filter(Boolean).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,3);
}
