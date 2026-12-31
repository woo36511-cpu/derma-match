import officialFormats from '../data/cleanserOfficialFormats.json';
import sameReviewedProductPage from './sameReviewedProductPage.js';
import getAdultFacialScopeIssue from './getAdultFacialScopeIssue.js';
// Orthogonal cleanser taxonomy. A product name is only a classification candidate, never efficacy evidence.
export const CLEANSER_SUBTYPES = Object.freeze(["milk","cream","oil","foam","bubble","gel","gel_to_foam","oil_to_foam","milk_to_foam","pack_to_foam","water","liquid","powder","soap_bar","syndet_bar","scrub","wipe","tteoksop","other","unknown"]);
const CATEGORIES = ["cleanser","cleansing_milk","cleansing_oil","gel_cleanser","bha_cleanser","enzyme_cleanser","cleansing_balm"];
const RULES = [
  // Manufacturer-marketed format only; does not establish solid soap chemistry or cleansing performance.
  ["tteoksop", /떡\s*솝|떡\s*클렌저/iu],
  ["excluded_balm", /클렌징\s*밤|클렌저\s*밤|\bcleansing[\s-]*balm\b/iu],
  ["pack_to_foam", /팩\s*(?:투|to)\s*폼|\b(?:pack|mask)[\s-]*to[\s-]*foam\b/iu],
  ["gel_to_foam", /젤\s*(?:투|to)\s*폼|\bgel[\s-]*to[\s-]*foam\b/iu],
  ["milk_to_foam", /밀크\s*(?:투|to)\s*폼|\bmilk[\s-]*to[\s-]*foam\b/iu],
  ["oil_to_foam", /오일\s*(?:투|to)\s*폼|\boil[\s-]*to[\s-]*foam\b/iu],
  ["bubble", /버블\s*(?:폼|클렌저|워시)|무스\s*(?:폼|클렌저|워시)|\b(?:bubble|mousse)[\s-]*(?:foam|cleanser|wash)\b/iu],
  ["wipe", /클렌징\s*(?:패드|티슈|시트)|\bcleansing[\s-]*(?:pad|wipe|tissue|sheet)s?\b/iu],
  ["scrub", /스크럽|\bscrub\b/iu],
  ["powder", /파우더\s*(?:워시|클렌저|클렌징|폼)|분말\s*세안|\bpowder[\s-]*(?:wash|cleanser|cleansing|foam)\b/iu],
  ["syndet_bar", /신데트\s*(?:바|비누)|\bsyndet(?:[\s-]*bar)?\b/iu],
  ["soap_bar", /세안\s*비누|클렌징\s*비누|\b(?:facial|cleansing)[\s-]*soap\b/iu],
  ["milk", /클렌징\s*(?:밀크|로션)|(?:밀크|로션)\s*(?:클렌저|클렌징)|\b(?:cleansing[\s-]*(?:milk|lotion)|milk[\s-]*cleanser)\b/iu],
  ["oil", /클렌징\s*오일|오일\s*클렌저|\b(?:cleansing[\s-]*oil|oil[\s-]*cleanser)\b/iu],
  ["water", /클렌징\s*워터|미셀라\s*(?:워터|클렌징)|\b(?:cleansing[\s-]*water|micellar[\s-]*water)\b/iu],
  ["gel", /클렌징\s*젤|젤\s*(?:클렌저|워시)|\b(?:cleansing[\s-]*gel|gel[\s-]*(?:cleanser|wash))\b/iu],
  ["foam", /클렌징\s*폼|폼\s*(?:클렌저|클렌징|워시)|(?:클렌저|클렌징)\s*폼|\b(?:cleansing[\s-]*foam|foam(?:ing)?[\s-]*(?:cleanser|wash))\b|포어\s*클리어링\s*폼/iu],
  ["cream", /클렌징\s*크림|크림\s*클렌저|\b(?:cleansing[\s-]*cream|cream[\s-]*cleanser)\b/iu],
  ["liquid", /리퀴드\s*클렌저|액상\s*세안|\bliquid[\s-]*(?:cleanser|wash)\b/iu],
];
export function classifyCleanser(product) {
  if (!CATEGORIES.includes(product?.category)) return null;
  const name=String(product.name??"").normalize("NFKC");
  const legacy={cleansing_milk:"milk",cleansing_oil:"oil",gel_cleanser:"gel",cleansing_balm:"excluded_balm"}[product.category];
  const hits=RULES.filter(([,re])=>re.test(name)).map(([key])=>key);
  if(legacy==="excluded_balm"||hits.includes("excluded_balm")||getAdultFacialScopeIssue(product)==="클렌징밤 제외 범위")return {subCategory:"excluded_balm",classificationBasis:"scope_exclusion"};
  const transition=hits.filter(x=>["gel_to_foam","oil_to_foam","milk_to_foam","pack_to_foam"].includes(x));
  if(transition.length>1)return {subCategory:"unknown",classificationBasis:"conflict"};
  const unique=hits.filter(x=>!(hits.includes("bubble")&&x==="foam")&&!(hits.includes("powder")&&x==="foam")&&!(hits.includes("syndet_bar")&&x==="soap_bar"));
  if(!transition.length&&(unique.length>1||(legacy&&unique.length===1&&legacy!==unique[0])))return {subCategory:"unknown",classificationBasis:"conflict"};
  // Official format is descriptive metadata, never a recommendation or safety gate.
  // Exact ID/alias + name + size + official page are all required; no name-only joins.
  const ids=[product.id,...(product.legacyLookupIds??[]),product.formulaLookupId,product.experienceLookupId].filter(Boolean);
  // The canonical reviewed product may store its exact brand page under a separate official source type.
  // Only the descriptive format resolver accepts it; all identity checks below still apply.
  const urls=[product.officialUrl,...(product.evidence?.sources??[]).filter(x=>['official_domestic_product_page','official_domestic_brand_product_page'].includes(x.sourceType)).map(x=>x.url)].filter(Boolean);
  // A listed row may lack officialUrl even when its listing is the reviewed official page.
  // Permit only exact canonical listed ID + exact reviewed HTTPS page; never arbitrary retailer or alias.
  const matches=ids.map(id=>officialFormats[id]).filter(r=>r&&r.name===product.name&&r.volume===product.volume&&(
    urls.some(url=>sameReviewedProductPage(url,r.sourceUrl))||
    (!urls.length&&typeof product.id==='string'&&product.id.startsWith('listed:')&&r.id===product.id&&
     r.sourceType==='official_domestic_product_page'&&r.sourceUrl.startsWith('https://')&&product.listingUrl===r.sourceUrl)
  ));
  const formats=[...new Set(matches.map(r=>r.subCategory))];
  // Exact reviewed oil-pad format: oil names the impregnating medium, not the physical format.
  // Do not override a legacy category, balm exclusion, other name conflict, or unmatched identity.
  if(formats.length===1&&formats[0]==="wipe"&&!legacy&&unique.length===1&&unique[0]==="oil"&&/클렌징\s*오일\s*패드/u.test(name))return {subCategory:"wipe",classificationBasis:"official_format_reviewed"};
  // A transition name used to return early, bypassing exact official evidence entirely.
  // Keep previous candidate behavior when evidence is absent; reject incompatible reviewed formats.
  if(transition.length===1){
    const subtype=transition[0];
    if(formats.length>1||(formats.length===1&&formats[0]!==subtype))return {subCategory:"unknown",classificationBasis:"conflict"};
    if(formats.length===1){
      const compatibleLegacy=legacy===undefined||legacy===subtype||legacy===subtype.split("_to_")[0]||legacy==="foam";
      if(!compatibleLegacy)return {subCategory:"unknown",classificationBasis:"conflict"};
      return {subCategory:subtype,classificationBasis:"official_format_reviewed"};
    }
    return {subCategory:subtype,classificationBasis:"name_candidate"};
  }
  if(formats.length===1&&(!legacy||legacy===formats[0])&&(!unique.length||unique[0]===formats[0]))return {subCategory:formats[0],classificationBasis:"official_format_reviewed"};
  if(formats.length>1||(formats.length===1&&((legacy&&legacy!==formats[0])||(unique.length&&unique[0]!==formats[0]))))return {subCategory:"unknown",classificationBasis:"conflict"};
  if(legacy)return {subCategory:legacy,classificationBasis:"legacy_category"};
  if(unique.length===1)return {subCategory:unique[0],classificationBasis:"name_candidate"};
  return {subCategory:"unknown",classificationBasis:"unconfirmed"};
}
export function groupRankedCleansers(products) {
  const groups={};
  for(const product of products){
    const classification=classifyCleanser(product);
    if(!classification||classification.subCategory==="excluded_balm")continue;
    (groups[classification.subCategory]??=[]).push(product);
  }
  return groups;
}
