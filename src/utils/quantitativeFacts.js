// Concentrations stay on the stated basis. No density, purity, or active fraction assumptions.
const scale = {'%': 1, ppm: 1e4, ppb: 1e7};
const validPH = n => Number.isFinite(n) && n >= 0 && n <= 14;
const text = s => typeof s === 'string' && s.trim().length > 0;
const single = /^(?:세라마이드(?:엔피|엔에스|에이피|에이에스|이오피)|ceramide (?:np|ns|ap|as|eop)|판테놀|panthenol|글리세린|glycerin|나이아신아마이드|niacinamide|알란토인|베타인|콜레스테롤|소듐하이알루로네이트|하이알루로닉애씨드|아스코빅애씨드|아스코빌글루코사이드|토코페롤|마데카소사이드|아시아티코사이드|트라넥사믹애씨드|살리실릭애씨드|레티놀|레티날)$/iu;
function scopeFor(name) {
  if (single.test(name)) return 'individual';
  return /복합|혼합|콤플렉스|컴플렉스|블렌드|complex|blend|추출물|발효|여과물/iu.test(name) ? 'material' : 'unspecified';
}
function amount(name, number, unit, basis) {
  if (!text(name) || !Number.isFinite(number) || number <= 0 ||
      typeof unit !== 'string' || !Object.hasOwn(scale,unit) ||
      number > 100 * scale[unit] || !['unspecified','w/w','w/v','v/v'].includes(basis)) return null;
  return {name, scope:scopeFor(name), number, unit, basis, percent:number / scale[unit]};
}
function parseLabel(label) {
  if (!text(label)) return null;
  // One complete label only. Do not split a blend, a range, or a nested constituent.
  const m = /^([^()]+?)\s*\(((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(%|ppm|ppb)\)$/iu.exec(label.normalize('NFKC').trim());
  return m && amount(m[1].trim(), Number(m[2].replace(/,/g,'')), m[3].toLowerCase(), 'unspecified');
}
function parsePH(quote) {
  if (!text(quote)) return null;
  const q=quote.normalize('NFKC').trim();
  if (q==='약산성') return {description:q,min:null,max:null};
  const m=/^(?:pH\s*[:=]?|약산성)\s*(\d+(?:\.\d+)?)(?:\s*[~-]\s*(\d+(?:\.\d+)?))?$/iu.exec(q);
  if (!m) return null;
  const min=Number(m[1]),max=Number(m[2]??m[1]);
  return validPH(min)&&validPH(max)&&min<=max ? {min,max} : null;
}
function declaredValue({field,quote},formula) {
  if (field==='ingredientAmount') return formula.ingredients?.includes(quote) ? parseLabel(quote) : null;
  return parsePH(quote);
}
function measuredValue({field,value:v,analysis:a},formula) {
  if (field==='productPH') {
    if (!validPH(v?.number)||!Number.isFinite(a.temperatureC)||!text(a.dilution)||!text(a.preparation)) return null;
    return {min:v.number,max:v.number};
  }
  if (!text(v?.name)||!single.test(v.name) || !formula.ingredients?.some(s => (parseLabel(s)?.name??s)===v.name)
      || !['w/w','w/v','v/v'].includes(v.basis)) return null;
  return amount(v.name,v.number,v.unit,v.basis);
}
// S is necessary but insufficient. No comparison across reports, arms with different
// protocols, incomplete methods, or merely favorable marketing summaries.
function reviewedProtocol(field,t,value,sourceUrl) {
  const p=t.comparison;
  const expected = field==='hydrationMeasurement' ? 'hydration_gain' :
    field==='irritationMeasurement' ? 'mean_patch_index' : null;
  if (!expected || p?.metric!==expected || p.headToHeadVerified!==true ||
      p.interpretationReviewed!==true || p.primaryEndpoint!==true || p.reportUrl!==sourceUrl ||
      t.endpoint!==expected || (expected==='mean_patch_index'&&value.measurement<0)) return null;
  const keys=['reportId','protocolId','site','dose','dilution','frequency','timepoint','instrument',
    'environment','control','baseline','statistic','scale','analysisSet','comparisonProof'];
  // Unknown dimensions may change comparability. Keep the endpoint visible,
  // but require review of the schema before using a new dimension in ranking.
  const allowed=new Set([...keys,'metric','headToHeadVerified','interpretationReviewed','primaryEndpoint','reportUrl']);
  const studyKeys=new Set(['versionVerified','versionProofUrl','versionProof','batch','method','institution',
    'conditions','limitations','population','sampleSize','endpoint','duration','comparison']);
  if(Object.keys(p).some(k=>!allowed.has(k)) || Object.keys(t).some(k=>!studyKeys.has(k)) ||
     Object.keys(value).some(k=>!['unit','measurement'].includes(k)) || !text(t.batch))return null;
  const fields=[sourceUrl,field,value.unit,t.institution,t.population,t.duration,t.conditions,
    t.method,t.endpoint,t.limitations,...keys.map(k=>p[k])];
  if (!fields.every(x=>(text(x)&&!/^(?:unknown|n\/a|미확인|미상|불명|-)$/iu.test(x.trim())))) return null;
  return {key:JSON.stringify([t.sampleSize,...fields]),metric:expected,conditions:Object.fromEntries(keys.map(k=>[k,p[k]]))};
}
module.exports={parseLabel,parsePH,declaredValue,measuredValue,reviewedProtocol,validPH,scale};
