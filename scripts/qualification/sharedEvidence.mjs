import { fingerprint } from './evaluate.mjs';
const clean=s=>String(s).normalize('NFKC').trim().toLowerCase().replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,'');
const metrics=['lightweight','moisturizingFeel','sticky','irritationMention','rinseTightness'];
const https=s=>{try{return new URL(s).protocol==='https:'}catch{return false}};
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const integer=n=>Number.isSafeInteger(n)&&n>=0;

// Rights registry must be independently reviewed; absent entry = no ingestion.
// No author names, raw reviews, or personal information are persisted.
export function summarizeReviewBatches({formula,lookupId,batches=[],permissions=[]}){
  const hash=fingerprint(formula),seen=new Set(),valid=[],rejected=[];
  for(const b of batches){
    const permit=permissions.find(p=>p.provider===b.provider&&p.status==='allowed'&&p.scope==='aggregate_review_analysis'&&https(p.evidenceUrl)&&validDate(p.reviewedAt)&&validDate(p.expiresAt)&&p.expiresAt>=b.through&&p.reviewedAt<=b.collectedAt&&p.expiresAt>=b.collectedAt);
    let domainMatch=false;try{domainMatch=permit?.hostname===new URL(b.url).hostname}catch{}
    const bad=!permit||!domainMatch||!https(b.url)||b.lookupId!==lookupId||b.formulaHash!==hash||b.volume!==formula.volume||
      b.sameFormulaVerified!==true||b.deduplicated!==true||b.incentivizedExcluded!==true||
      !validDate(b.from)||!validDate(b.through)||!validDate(b.collectedAt)||b.from>b.through||b.through>b.collectedAt||
      !integer(b.count)||b.count===0||typeof b.batchId!=='string'||!b.batchId.trim()||seen.has(b.batchId)||
      !b.metrics||Object.keys(b.metrics).some(k=>!metrics.includes(k))||
      Object.values(b.metrics??{}).some(m=>!integer(m?.positive)||!integer(m?.negative)||m.positive+m.negative>b.count)||
      valid.some(v=>v.provider===b.provider); // one batch per provider; no unverified overlap
    if(bad){rejected.push({batchId:b.batchId??null,reason:'rights_identity_or_sample_unverified'});continue}
    seen.add(b.batchId);valid.push(b);
  }
  // Keep sources separate to avoid counting the same author across retailers.
  return {lookupId,formulaHash:hash,scope:'subjective_reports_only',approvalEffect:'none',
    sources:valid.map(b=>({provider:b.provider,url:b.url,from:b.from,through:b.through,count:b.count,
      metrics:Object.fromEntries(Object.entries(b.metrics).map(([k,m])=>[k,{...m,mentions:m.positive+m.negative,usable:m.positive+m.negative>=20}]))})),rejected};
}

export function buildResearchReport(formulas,research){
  const index=new Map(),counts=new Map(),products=[];
  for(const row of research){
    if(!row.key||!row.studies?.length||row.studies.some(s=>!/^\d+$/.test(s.pmid)||s.url!==`https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/`||s.scope!=='studied_formulation_only'||!s.limit||!validDate(s.reviewedAt)))throw Error('Invalid study record');
    for(const alias of row.aliases){const k=clean(alias);if(index.has(k))throw Error('Duplicate ingredient alias');index.set(k,row)}
  }
  for(const [lookupId,f] of Object.entries(formulas).sort(([a],[b])=>a.localeCompare(b))){
    const names=[...new Set(f.ingredients.map(clean))],matched=new Map();
    for(const n of names){counts.set(n,(counts.get(n)||0)+1);const row=index.get(n);if(row)matched.set(row.key,row)}
    products.push({lookupId,formulaHash:fingerprint(f),researchKeys:[...matched.keys()],scope:'ingredient_context_only',approvalEffect:'none'});
  }
  const queue=[...counts].filter(([n])=>!index.has(n)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([ingredient,productCount])=>({ingredient,productCount}));
  return {formulaCount:products.length,coveredProducts:products.filter(p=>p.researchKeys.length).length,uniqueNames:counts.size,queue,products};
}
