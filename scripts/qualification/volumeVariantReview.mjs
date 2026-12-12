import {fingerprint} from './evaluate.mjs';
// Worklist only: equal declarations are not proof of equal concentrations.
// Preserve each product ID, source, volume and existing approval or hold.
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,'');
const date=x=>Date.parse(x);
const fields=['facialUse','useDirections','role','texture','skinTarget','routineFormat','precautions'];
const safe=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
export function buildVolumeVariantReviewGroups({listings,formulas,evidenceById={},approvals=[],results=[],now=Date.now()}){
 const byId=new Map(listings.products.map(p=>[p.id,p]));
 const excluded=new Set((listings.discontinued??[]).map(p=>p.id));
 const states=new Map(results.map(p=>[p.lookupId,p]));
 const approval=new Map(approvals.map(p=>[p.lookupId,p]));
 const groups=new Map();
 for(const [id,f] of Object.entries(formulas)){
  const p=byId.get(id),state=states.get(id);
  if(!p||!p.brand||excluded.has(id)||state?.status==='excluded'||(p.sourceMarket&&p.sourceMarket!=='KR')||
     p.name!==f.name||p.category!==f.category||p.volume!==f.volume||p.officialUrl!==f.sourceUrl||
     !safe(f.sourceUrl)||!f.volume||!Array.isArray(f.ingredients)||!f.ingredients.length||
     f.ingredients.some(i=>typeof i!=='string'||!i.trim())||!Number.isFinite(date(f.checkedAt))||date(f.checkedAt)>now||now-date(f.checkedAt)>90*86400000)continue;
  const hash=fingerprint(f),e=evidenceById[id];
  const eligibleFacts=Object.entries(e?.lookupId===id&&e.formulaHash===hash?e.facts??{}:{}).filter(([k,v])=>fields.includes(k)&&v?.sourceUrl===f.sourceUrl&&v.sourceType==='official_domestic_product_page'&&v.verification==='reviewed'&&typeof v.quote==='string'&&v.quote.trim()&&Number.isFinite(date(v.checkedAt))&&date(v.checkedAt)<=now&&now-date(v.checkedAt)<=90*86400000&&v.unresolvedConflict!==true);
  const blocked=approval.get(id)?.catalogAudit?.status==='recheck_hold'||state?.gaps?.some(g=>/conflict|identity_review_pending|ingredient_caution_review|separate_special_use_review/u.test(g))||e?.unresolvedConflict===true||e?.observations?.unresolvedVersionConflict===true;
  const key=JSON.stringify([norm(p.brand),norm(f.name),f.category,f.ingredients]);
  const row={lookupId:id,name:f.name,brand:p.brand,category:f.category,volume:f.volume,sourceUrl:f.sourceUrl,formulaHash:hash,facts:Object.fromEntries(eligibleFacts),blocked:!!blocked};
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
 }
 const candidates=[];
 for(const rows of groups.values()){
  if(rows.length<2||new Set(rows.map(x=>norm(x.volume))).size<2)continue;
  rows.sort((a,b)=>a.lookupId.localeCompare(b.lookupId));
  const conflicts=fields.filter(k=>new Set(rows.flatMap(r=>r.facts[k]?[JSON.stringify(r.facts[k].value)]:[])).size>1);
  const work=rows.map(target=>({lookupId:target.lookupId,missing:fields.filter(k=>!target.facts[k]).map(field=>({field,donors:rows.filter(r=>r.lookupId!==target.lookupId&&!r.blocked&&r.facts[field]&&!conflicts.includes(field)).map(r=>({lookupId:r.lookupId,formulaHash:r.formulaHash,sourceUrl:r.sourceUrl,fact:r.facts[field]}))})).filter(x=>x.donors.length)}));
  candidates.push({brand:rows[0].brand,name:rows[0].name,category:rows[0].category,variants:rows.map(({facts,...r})=>({...r,verifiedFields:Object.keys(facts)})),conflicts,work:rows.some(r=>r.blocked)||conflicts.length?[]:work, status:rows.some(r=>r.blocked)||conflicts.length?'individual_hold_or_conflict_review':'manufacturer_same_formulation_confirmation_required',approvalEffect:'none'});
 }
 return {candidateGroups:candidates.length,candidateIds:candidates.reduce((n,g)=>n+g.variants.length,0),groups:candidates,approvalEffect:'none',notes:'Equal full ingredient declarations are a research signal only. Explicit current manufacturer confirmation is required before sharing facts or formulas across sizes; no data or approval is written.'};
}
