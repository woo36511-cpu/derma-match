import evidence from "../data/catalogQualificationEvidence.json";
import alternate from "../data/basicCareAlternateEvidence.json";
import factsContract from "./basicCareEvidenceFacts";
import { browserFingerprint } from "./provisionalCareCandidates";

const defaultOrder = category => category === "cleanser"
  ? ["tightness", "moisturizingFeel", "lightweight"]
  : ["moisturizingFeel", "lightweight"];
const current = (value, now) => {
  const date = Date.parse(value);
  return Number.isFinite(date) && date <= now && now-date <= 90*86400000;
};
const exactVolume = value => String(value ?? "").replace(/\s+/g, "").toLowerCase();

// These are gaps in public descriptive evidence, NOT measurements or proof of
// individual experience. Never suppress a question or modify eligibility.
export async function getExperienceQuestionPlan(product, {
  evidenceById=evidence, alternateById=alternate, fingerprint=browserFingerprint, now=Date.now(),
}={}) {
  const order=defaultOrder(product?.category);
  const fallback={order,priority:order,verified:false};
  const f=product?.catalogFormula, id=product?.experienceLookupId ?? product?.id;
  if(!f || !id || !Array.isArray(f.ingredients) || !f.ingredients.length ||
    f.name!==product.name || f.category!==product.category ||
    !exactVolume(product.volume) || exactVolume(f.volume)!==exactVolume(product.volume) ||
    f.sourceUrl!==product.officialUrl || !current(f.checkedAt,now)) return fallback;
  const hash=await fingerprint(f).catch(()=>null);
  if(!/^[a-f0-9]{64}$/.test(hash??""))return fallback;
  const e=evidenceById[id], a=alternateById[id];
  if(e && (e.lookupId!==id || e.formulaHash!==hash || e.unresolvedConflict===true ||
    e.observations?.unresolvedVersionConflict===true || e.observations?.unresolvedConflict===true ||
    Object.values(e.facts??{}).some(x=>x?.unresolvedConflict===true)))return fallback;
  const resolved=factsContract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate:a,now});
  if(["canonical_identity_mismatch","declared_formula_conflict","existing_fact_conflict"].includes(resolved.reason) ||
    resolved.graded.conflicts.length)return fallback;
  const reviewed=(key,values)=>{
    const x=e?.facts?.[key];
    return x?.verification==="reviewed" && x.sourceType==="official_domestic_product_page" &&
      x.sourceUrl===f.sourceUrl && typeof x.quote==="string" && x.quote.trim() &&
      current(x.checkedAt,now) && values.includes(x.value);
  };
  const hints={
    lightweight:["light","medium","rich"].includes(resolved.facts.texture?.value),
    // A reviewed fit band is a routing clue, not measured moisture feel.
    moisturizingFeel:reviewed("fitBand",["dry_rich","normal_medium","combination_light","oily_rinse","dry_rich_rinse","dry_medium_rinse","normal_rinse","combination_rinse"]),
    tightness:reviewed("rinseComfort",["reviewed_for_oily_no_tightness","reviewed_for_dry_rinse","reviewed_for_normal_rinse","reviewed_for_combination_rinse"]),
  };
  const priority=order.filter(k=>!hints[k]);
  return {order:[...priority,...order.filter(k=>hints[k])],priority,verified:true};
}
