const {scale,validPH}=require('./quantitativeFacts');

// Explicit requested ranges are preferences, never clinical thresholds.
// Each slot selects one criterion. Missing data has no numerical fallback.
function criterion(row,context) {
  const {slot,publicEvidence:e}=row;
  const q=e?.quantitative;
  if (!q||row.eligible===false) return null;
  const pref=context.quantitativePreferences?.[slot];
  if (pref && ['productPH','ingredientAmount'].includes(pref.field)) {
    const ph=pref.field==='productPH';
    const {min,max,origin}=pref;
    if (!['declared','measured'].includes(origin)||!Number.isFinite(min)||!Number.isFinite(max)||min>max||min<0||
        (ph?!validPH(max):typeof pref.unit!=='string'||!Object.hasOwn(scale,pref.unit)||max>100*scale[pref.unit])) return null;
    const candidates=(ph?q.ph:q.amounts).filter(x=>x.origin===origin && (ph ||
      (x.value.name===pref.name && x.value.scope==='individual' && x.value.basis===pref.basis)));
    if (candidates.length!==1) return null;
    const {analysis:a,value:v}=candidates[0];
    const low=ph?v.min:v.percent*scale[pref.unit], high=ph?v.max:low;
    if (!Number.isFinite(low)||!Number.isFinite(high)) return null;
    const equal=(x,y)=>Math.abs(x-y)<=Number.EPSILON*4*Math.max(Math.abs(x),Math.abs(y));
    const inside=(low>=min||equal(low,min)) && (high<=max||equal(high,max));
    if (!inside && low<=max && high>=min) return null; // partial overlap
    const conditions=a?[a.institution,a.method,a.conditions,a.temperatureC,a.dilution,a.preparation]:[];
    return {key:JSON.stringify([slot,pref.field,origin,...conditions]),field:pref.field,
      order:inside?0:1,reason:inside?'in_requested_range':'outside_requested_range'};
  }
  const field=pref?.field??(context.mainConcern==='dehydration'&&slot!=='cleanser'?'hydrationMeasurement':null);
  if (!['hydrationMeasurement','irritationMeasurement'].includes(field)) return null;
  const studies=(e.studies??[]).filter(s=>s.field===field);
  if(studies.length!==1||!studies[0].protocol) return null;
  const s=studies[0];
  return {key:JSON.stringify([slot,field,s.protocol.key]),field,reason:'reviewed_head_to_head',
    order:field==='hydrationMeasurement'?-s.value.measurement:s.value.measurement};
}

// First run the unchanged ranking. Within exact ties, permute ONLY the
// positions occupied by comparable items. Pairwise "unknown = tied" in sort
// would not be transitive and could move an unrelated product.
function refineQuantitativeTies(sorted,context,prior) {
  const output=sorted.map(row=>{
    if (!row.quantitativeComparison) return row;
    const next={...row};
    delete next.quantitativeComparison;
    return next;
  });
  let start=0;
  while(start<sorted.length) {
    let end=start+1;
    while(end<sorted.length&&prior(sorted[start],sorted[end])===0) end++;
    const buckets=new Map();
    for(let i=start;i<end;i++) {
      const c=criterion(sorted[i],context);
      if(!c) continue;
      if(!buckets.has(c.key)) buckets.set(c.key,[]);
      buckets.get(c.key).push({i,...c});
    }
    for(const entries of buckets.values()) {
      if(entries.length<2) continue;
      const ordered=entries.slice().sort((a,b)=>a.order-b.order||a.i-b.i);
      ordered.forEach(({i,field,reason},j)=>{
        output[entries[j].i]={...sorted[i],quantitativeComparison:{field,reason}};
      });
    }
    start=end;
  }
  return output;
}
module.exports={refineQuantitativeTies};
