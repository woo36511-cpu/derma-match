// Shared read-only adapter; source registry entries are reviewed identity evidence, never formulas.
const norm = v => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const categories = new Set(['cleanser','toner','serum','moisturizer','sunscreen']);
const identity = p => [p.brand,p.category,norm(p.name),norm(p.volume)].join('|');
function safeUrl(s) {
  try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password && !u.port && !u.hash ? u : null; } catch { return null; }
}
function page(s) {
  const u=safeUrl(s); if(!u)return null;
  const sku=u.pathname.match(/^\/product\/[^/]+\/(\d+)(?:\/|$)/)?.[1] ?? u.searchParams.get('product_no') ?? u.searchParams.get('goodsNo') ?? u.searchParams.get('branduid');
  return u.hostname.replace(/^(www|m)\./,'')+':'+(sku && /^\d+$/.test(sku) ? sku : u.pathname+u.search);
}
function buildListedBridge(retail, legacy, discontinued, sources, scopeCheck=()=>null) {
  const ids=new Set(), legacyById=new Map(legacy.map(p=>[p.id,p])), legacyIds=new Set(legacyById.keys()), retailById=new Map(retail.map(p=>[p.id,p])), excluded=new Set(discontinued.map(p=>p.id));
  const excludedPages=new Set(discontinued.map(p=>page(p.officialUrl)).filter(Boolean));
  const oldIdentities=new Set(legacy.map(identity)), oldPages=new Set(legacy.map(p=>page(p.officialUrl)).filter(Boolean));
  const sourcePages=new Map();
  for(const [id,s] of Object.entries(sources)) { const k=page(s.officialUrl); if(k)sourcePages.set(k,[...(sourcePages.get(k)??[]),id]); }
  const exactSource=(p,s)=>Boolean(s&&safeUrl(s.officialUrl)&&s.name===p?.name&&s.brand===p?.brand&&
    s.category===p?.category&&s.volume===p?.volume&&s.sourceMarket==='KR'&&
    s.listingUrl===p?.listingUrl&&s.identityReference);
  const reviewedListedAlias=(p,s)=>{
    if(!s?.formulaLookupId||s.formulaLookupId===p.id||legacyById.has(s.formulaLookupId))return null;
    const target=retailById.get(s.formulaLookupId), targetSource=sources[s.formulaLookupId];
    return target&&targetSource&&!targetSource.formulaLookupId&&exactSource(target,targetSource)&&
      page(targetSource.officialUrl)===page(s.officialUrl)&&target.category===p.category&&target.volume===p.volume
      ? target : null;
  };
  const rows=[], ready=[];
  for(const p of retail) {
    if(!/^listed:[a-f0-9]{20,24}$/.test(p.id) || ids.has(p.id) || legacyIds.has(p.id)) throw Error('Invalid or duplicate listed ID: '+p.id);
    ids.add(p.id);
    const s=sources[p.id], u=safeUrl(s?.officialUrl), listingPage=page(p.listingUrl), sourcePage=page(s?.officialUrl);
    const aliasTarget=s?.formulaLookupId ? legacyById.get(s.formulaLookupId) : null;
    const listedAliasTarget=reviewedListedAlias(p,s);
    const reviewedAlias=Boolean((aliasTarget && sourcePage && page(aliasTarget.officialUrl)===sourcePage &&
      aliasTarget.category===p.category && aliasTarget.volume===p.volume)||listedAliasTarget);
    const unreviewedSourceOverlap=sourcePage&&sourcePages.get(sourcePage)?.some(id=>{
      if(id===p.id)return false;
      const other=retailById.get(id), otherSource=sources[id];
      return !(otherSource?.formulaLookupId===p.id&&reviewedListedAlias(other,otherSource))&&
        !(s?.formulaLookupId===id&&listedAliasTarget);
    });
    let status='ready';
    if(excluded.has(p.id)||excludedPages.has(listingPage)||excludedPages.has(sourcePage)||p.availabilityReason?.startsWith('official_discontinued')||scopeCheck(p)||!categories.has(p.category)||(p.sourceMarket&&p.sourceMarket!=='KR')) status='excluded';
    else if(!/^\d+(?:\.\d+)?(?:ml|g)$/.test(p.volume??'')) status='exact_volume_needs_review';
    else if((oldIdentities.has(identity(p))||oldPages.has(listingPage)||oldPages.has(sourcePage)||unreviewedSourceOverlap)&&!reviewedAlias) status='identity_overlap_needs_review';
    else if(!exactSource(p,s)||(s.formulaLookupId&&!reviewedAlias)) status='official_source_needs_review';
    rows.push({id:p.id,name:p.name,volume:p.volume,category:p.category,listingUrl:p.listingUrl,status});
    if(status==='ready') ready.push({...p,officialUrl:u.href,sourceMarket:'KR',...(reviewedAlias&&{formulaLookupId:s.formulaLookupId})});
  }
  return {ready,rows};
}
module.exports={buildListedBridge};
