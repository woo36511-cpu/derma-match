import { employeeOffer } from './search-audience.mjs';
// Narrow the already vetted output of publish-brand-search-snapshot.mjs.
// Never feed raw discovery data here. Only the search index may be written.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import scopeIssue from '../src/utils/getAdultFacialScopeIssue.js';
import isFragrance from '../src/utils/isFragranceProduct.js';

const target = 'src/data/routineLookupExpansion.json';
const categories = new Set(['cleanser', 'toner', 'serum', 'moisturizer', 'sunscreen']);
const allowed = new Set(['id','name','brand','brandAlias','category','volume','officialUrl','image','sourceMarket']);
const norm = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const validText = s => typeof s === 'string' && s.trim() && s.length <= 128;
const record = v => v && typeof v === 'object' && !Array.isArray(v);
function https(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const u = new URL(value);
  return u.protocol === 'https:' && !u.username && !u.password && !u.port && !u.hash ? u : null;
}
// Mirror discontinuedProducts.pageIdentity without importing its mutable JSON snapshot.
function page(value) {
  if (!value || !URL.canParse(value)) return null;
  const u = new URL(value);
  const sku = u.pathname.match(/^\/product\/[^/]+\/(\d+)(?:\/|$)/)?.[1] ??
    u.searchParams.get('product_no') ?? u.searchParams.get('goodsNo') ?? u.searchParams.get('branduid');
  return u.hostname.replace(/^(?:www|m)\./, '') + ':' + (sku && /^\d+$/.test(sku) ? sku : u.pathname + u.search);
}
function keys(p) {
  const result = new Set();
  for (const id of [p.id,p.lookupId,p.formulaLookupId,...(p.legacyLookupIds ?? [])]) {
    if (id) result.add('id:' + id);
  }
  for (const link of [p.officialUrl,p.listingUrl,p.sourceUrl,p.link]) {
    const k = page(link);
    if (k) result.add('page:' + k);
  }
  if (p.brand && p.name && p.category) {
    const category = p.category === 'cream' ? 'moisturizer' : p.category;
    for (const name of [p.name,...(p.aliases ?? [])]) {
      result.add(['identity',norm(p.brand),category,norm(name),norm(p.volume)].join(':'));
    }
  }
  return result;
}
function eligible(p) {
  return /^lookup:[a-z0-9]+:[a-z0-9-]{1,120}$/.test(p.id) && validText(p.name) &&
    validText(p.brand) && categories.has(p.category) && (!Object.hasOwn(p,'sourceMarket') || p.sourceMarket === 'KR') &&
    Object.keys(p).every(k=>allowed.has(k)) && (!Object.hasOwn(p,'brandAlias') || validText(p.brandAlias)) &&
    (!Object.hasOwn(p,'volume') || (typeof p.volume === 'string' && /^\d+(?:\.\d+)?(?:ml|g|매)$/.test(p.volume) && parseFloat(p.volume)>0)) &&
    https(p.officialUrl) && (!Object.hasOwn(p,'image') || https(p.image)) &&
    !scopeIssue(p) && !isFragrance(p.name) && !/증정품|사은품|비매품|견본품|\bgift\s*only\b/iu.test(p.name);
}
function index(catalog) {
  if (catalog?.market !== 'KR' || catalog.provenance !== 'official_listing_identity_only' ||
      !Array.isArray(catalog.products) || !record(catalog.brands ?? {}) || !Array.isArray(catalog.discontinued ?? []))
    throw Error('Expected a domestic search index');
  const rows = new Map();
  for (const p of catalog.products) {
    if (!validText(p?.id) || rows.has(p.id)) throw Error('Missing or duplicate discovery ID');
    rows.set(p.id,p);
  }
  return rows;
}
export function searchAdditions({before, staged, base, retail, sources, strict, basic}) {
  const original = index(before), next = index(staged);
  if (!isDeepStrictEqual(before.discontinued ?? [],staged.discontinued ?? []) ||
      [...original.keys()].some(id=>!next.has(id)))
    throw Error('Removal or discontinuation requires reconciliation outside add-only search');
  if (base?.market !== 'KR' || !Array.isArray(base.products) || !Array.isArray(retail) ||
      !record(sources) || !Array.isArray(strict) || !Array.isArray(basic?.records))
    throw Error('Incomplete identity references');
  const seen = new Set();
  for (const row of [...original.values(),...base.products,...retail,...Object.values(sources),
    ...strict,...basic.records,...(before.discontinued ?? []),...(base.discontinued ?? [])]) {
    for (const key of keys(row)) seen.add(key);
  }
  const deferred = [], pending = [], counts = new Map();
  for (const [id,p] of next) {
    if (original.has(id)) continue;
    if (employeeOffer(p)) { deferred.push({id,reason:'staff_only_offer'}); continue; }
    if (!eligible(p)) { deferred.push({id,reason:'scope_or_shape'}); continue; }
    const k = keys(p);
    if ([...k].some(key=>seen.has(key))) { deferred.push({id,reason:'existing_identity'}); continue; }
    for (const key of k) counts.set(key,(counts.get(key) ?? 0)+1);
    pending.push({p,k});
  }
  const added = [], brands = {...before.brands};
  for (const {p,k} of pending) {
    if ([...k].some(key=>counts.get(key)>1)) { deferred.push({id:p.id,reason:'batch_collision'}); continue; }
    const key = p.id.split(':')[1];
    if (!Object.hasOwn(brands,key) && Object.hasOwn(staged.brands ?? {},key)) {
      const brand = staged.brands[key];
      if (brand?.name !== p.brand || !https(brand.officialCatalogUrl) ||
          https(brand.officialCatalogUrl).hostname.replace(/^(?:www|m)\./,'') !== https(p.officialUrl).hostname.replace(/^(?:www|m)\./,'')) {
        deferred.push({id:p.id,reason:'brand_mismatch'}); continue;
      }
      brands[key]=brand;
    }
    added.push(p);
  }
  const result = added.length ? {...before,brands,products:[...before.products,...added]} : before;
  return {result,added,deferred};
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const read = file => JSON.parse(readFileSync(file,'utf8'));
  const original = process.argv[2] ? readFileSync(process.argv[2],'utf8') :
    execFileSync('git',['show','HEAD:'+target],{encoding:'utf8',maxBuffer:64*1024*1024});
  const {result,added,deferred}=searchAdditions({
    before:JSON.parse(original),staged:read(target),base:read('src/data/routineLookupProducts.json'),
    retail:read('src/data/retailRoutineLookup.json'),sources:read('src/data/listedFormulaSources.json'),
    strict:read('src/data/catalogRecommendationApprovals.json'),basic:read('src/data/basicCareRecommendationApprovals.json'),
  });
  writeFileSync(target,added.length ? JSON.stringify(result,null,2)+'\n' : original);
  console.log(JSON.stringify({lane:'search-additions',added:added.length,deferred,approvalEffect:'none'}));
}
