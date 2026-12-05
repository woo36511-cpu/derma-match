import {evaluateBatch} from './evaluate.mjs';
const bands=['light','medium','rich'];
const pairs={dry:'rich',normal:'medium',normal_or_combination:'light'};
export function independentFitShadow({listings,formulas,approvals=[],evidenceById={},observationsById={},scopeCheck}){
 const strict=evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const rows=strict.map(s=>{
  const id=s.lookupId,f=formulas[id],hash=s.formulaHash,e=evidenceById[id],o=observationsById[id];
  const scoped=!!hash&&s.status!=='excluded';
  const leaveOn=scoped&&['moisturizer','toner','serum'].includes(f.category)&&!/(패드|미스트|\bpad\b|\bmist\b)/iu.test(f.name);
  const valid=leaveOn&&o?.lookupId===id&&o.formulaHash===hash&&o.sourceUrl===f.sourceUrl&&Number.isFinite(Date.parse(o.checkedAt));
  const fact=e?.facts?.texture;
  const reviewed=scoped&&e?.lookupId===id&&e.formulaHash===hash&&fact?.sourceUrl===f.sourceUrl&&fact.sourceType==='official_domestic_product_page'&&fact.verification==='reviewed'&&typeof fact.quote==='string'&&fact.quote.trim()&&Number.isFinite(Date.parse(fact.checkedAt));
  const texture=reviewed&&bands.includes(fact.value)?{value:fact.value,source:'reviewed_official_description'}:valid&&bands.includes(o.texture?.value)&&o.texture.source==='prior_reviewed_official_description'&&typeof o.texture.quote==='string'&&o.texture.quote.trim()?{value:o.texture.value,source:o.texture.source}:null;
  const hydration=valid&&Object.hasOwn(pairs,o.hydration?.audience)&&o.hydration.source==='prior_reviewed_manufacturer_positioning'&&typeof o.hydration.summary==='string'&&o.hydration.summary.trim()?{audience:o.hydration.audience,source:o.hydration.source}:null;
  return {lookupId:id,strictStatus:s.status,strictGaps:[...s.gaps],leaveOn,texture,hydration,templateMismatch:!!(texture&&hydration&&pairs[hydration.audience]!==texture.value),hydrationLevel:null,hydrationSupport:null,lightweightFit:null,sensitivitySafe:false,routineEligible:false,rankingEligible:false,purchaseEligible:false,approvalEffect:'none',productionEffect:'none'};
 });
 const counts={total:rows.length,leaveOn:rows.filter(x=>x.leaveOn).length,textureKnown:rows.filter(x=>x.texture).length,bothKnown:rows.filter(x=>x.texture&&x.hydration).length,templateMismatch:rows.filter(x=>x.templateMismatch).length,additionalApprovals:0};
 return {counts,strictCounts:strict.reduce((a,x)=>(a[x.status]=(a[x.status]??0)+1,a),{}),rows,approvalEffect:'none',productionEffect:'none'};
}
