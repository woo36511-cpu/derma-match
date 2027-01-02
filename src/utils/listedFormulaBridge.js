// Shared read-only adapter; source registry entries are reviewed identity evidence, never formulas.
const norm = v => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
// Size is an offer/identity detail, not a skincare efficacy measurement.
const normalizeVolume = value => {
  const s=String(value??'').normalize('NFKC').toLowerCase().replace(/\s+/gu,'').replace(/밀리리터/gu,'ml').replace(/그램/gu,'g');
  return /^\d+(?:\.\d+)?(?:ml|g)$/u.test(s) && Number.parseFloat(s)>0 ? s : null;
};
// A reviewed single-item count is an exact offer identity too. Keep it separate
// from mass/volume so a package count can never imply formulation equivalence.
const normalizeReviewedCount = value => {
  const s=String(value??'').normalize('NFKC').toLowerCase().replace(/\s+/gu,'');
  const match=s.match(/^(\d+(?:\.\d+)?)(?:매|개|ea|pads?)$/u);
  return match && Number.parseFloat(match[1])>0 ? `${Number.parseFloat(match[1])}매` : null;
};
const normalizeReviewedOffer = value => normalizeVolume(value) ?? normalizeReviewedCount(value);
function titleVolumeHint(name) {
  const s=String(name??'').normalize('NFKC');
  if(/세트|증정|기획|묶음|리필|1\s*\+\s*1|\d+\s*(?:ml|g)\s*[x×*]\s*\d+|(?:^|[\s,])(?:[2-9]|\d{2,})\s*(?:개|입|병)(?=$|[\s,])/iu.test(s))return null;
  const matches=[...s.matchAll(/(?:^|[^\d.])(\d+(?:\.\d+)?\s*(?:ml|g|밀리리터|그램))(?![\p{L}\p{N}])/giu)];
  return matches.length===1 ? normalizeVolume(matches[0][1]) : null;
}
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
  const reviewedIdentity=(p,s)=>Boolean(s&&safeUrl(s.officialUrl)&&s.name===p?.name&&s.brand===p?.brand&&
    s.category===p?.category&&s.sourceMarket==='KR'&&s.listingUrl===p?.listingUrl&&s.identityReference);
  const effectiveVolume=(p,s)=>{
    const stored=normalizeReviewedOffer(p.volume);
    if(stored)return stored;
    if(String(p.volume??'').trim() || !reviewedIdentity(p,s))return null;
    const reviewed=normalizeReviewedOffer(s.volume), hint=titleVolumeHint(p.name);
    // A title alone is research-only; a reviewed source must establish the offer size.
    if(!reviewed || (hint && hint!==reviewed))return null;
    // Do not infer a single size for a mixed/bundle listing.
    const title=String(p.name??'').normalize('NFKC');
    if(/세트|증정|기획|묶음|리필|1\s*\+\s*1|\d+\s*(?:ml|g)\s*[x×*]\s*\d+|(?:^|[\s,])(?:[2-9]|\d{2,})\s*(?:개|입|병)(?=$|[\s,])/iu.test(title))return null;
    if([...title.matchAll(/(?:^|[^\d.])(\d+(?:\.\d+)?\s*(?:ml|g|밀리리터|그램))(?![\p{L}\p{N}])/giu)].length>1)return null;
    return reviewed;
  };
  const reviewedVolumeOmission=(p,s)=>{
    if(!reviewedIdentity(p,s)||String(p.volume??'').trim()||String(s.volume??'').trim()||!/^[0-9]+$/u.test(String(s.sourceProductId??'')))return false;
    const listingPage=page(p.listingUrl), sourcePage=page(s.officialUrl), identityPage=page(s.identityReference);
    return Boolean(listingPage&&listingPage===sourcePage&&sourcePage===identityPage&&sourcePage.endsWith(`:${s.sourceProductId}`));
  };
  const exactSource=(p,s)=>reviewedIdentity(p,s)&&Boolean(
    (normalizeReviewedOffer(p.volume)&&normalizeReviewedOffer(p.volume)===normalizeReviewedOffer(s.volume))||
    reviewedVolumeOmission(p,s)
  );
  const reviewedListedAlias=(p,s)=>{
    if(!s?.formulaLookupId||s.formulaLookupId===p.id||legacyById.has(s.formulaLookupId))return null;
    const original=retailById.get(s.formulaLookupId), targetSource=sources[s.formulaLookupId];
    const target=original&&{...original,volume:effectiveVolume(original,targetSource)};
    return target&&target.volume&&p.volume&&targetSource&&!targetSource.formulaLookupId&&exactSource(target,targetSource)&&
      page(targetSource.officialUrl)===page(s.officialUrl)&&target.category===p.category&&target.volume===p.volume
      ? target : null;
  };
  const rows=[], ready=[];
  for(const original of retail) {
    const volume=effectiveVolume(original,sources[original.id]);
    const p=volume?{...original,volume}:original;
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
    else if(!volume&&!reviewedVolumeOmission(p,s)) status='exact_volume_needs_review';
    else if((oldIdentities.has(identity(p))||oldPages.has(listingPage)||oldPages.has(sourcePage)||unreviewedSourceOverlap)&&!reviewedAlias) status='identity_overlap_needs_review';
    else if(!exactSource(p,s)||(s.formulaLookupId&&!reviewedAlias)) status='official_source_needs_review';
    const hint=status==='exact_volume_needs_review'&&!String(original.volume??'').trim()?titleVolumeHint(original.name):null;
    rows.push({id:p.id,name:p.name,volume:p.volume,category:p.category,listingUrl:p.listingUrl,status,...(hint?{volumeHint:hint,volumeHintStatus:'unverified_listing_title'}:{})});
    if(status==='ready') {
      // The reviewed Korean Nature Republic source registry supplies the SKU even
      // when the retailer listing does not carry it. Pass the exact canonical
      // identity through to the strict popup parser; never replace a conflicting SKU.
      const sourceSku=String(s.sourceProductId??'');
      const natureRepublicSku=p.brand==='네이처리퍼블릭' &&
        /^\d+$/u.test(sourceSku) && s.officialUrl===s.identityReference &&
        u.href===`https://www.naturerepublic.com/goods/goods/view?no=${sourceSku}` &&
        (p.sourceProductId===undefined || p.sourceProductId===null);
      ready.push({...p,officialUrl:u.href,sourceMarket:'KR',
        ...(natureRepublicSku&&{sourceProductId:sourceSku}),...(reviewedAlias&&{formulaLookupId:s.formulaLookupId})});
    }
  }
  return {ready,rows};
}

/** A newly discovered legacy row must not shadow an exact verified listed ID.
 * Existing catalog records and explicit discontinuation remain untouched.
 * Return only identities already active before applying the discovery snapshot.
 */
function protectedListedDiscoveryKeys(retail, legacy, discontinued, sources, formulas, scopeCheck) {
  const { ready } = buildListedBridge(retail, legacy, discontinued, sources, scopeCheck);
  const pages=new Set(), identities=new Set();
  for(const p of ready) {
    const saved=formulas[p.id];
    if(!saved || saved.name!==p.name || saved.category!==p.category ||
      saved.volume!==p.volume || saved.sourceUrl!==p.officialUrl ||
      !Number.isFinite(Date.parse(saved.checkedAt)) ||
      !Array.isArray(saved.ingredients) || !saved.ingredients.length) continue;
    for(const value of [p.officialUrl,p.listingUrl]) {
      const key=page(value); if(key)pages.add(key);
    }
    identities.add(identity(p));
  }
  return {pages,identities};
}
function shadowsVerifiedListed(p, keys) {
  const key=page(p.officialUrl);
  return Boolean((key && keys.pages.has(key)) || keys.identities.has(identity(p)));
}
module.exports={buildListedBridge,normalizeVolume,titleVolumeHint,protectedListedDiscoveryKeys,shadowsVerifiedListed};
