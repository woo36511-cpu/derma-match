import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Review routing only. A proposal means the actual planner accepted a candidate,
// not that an approval was written, published or recommended to any user.
// Keep both planners' raw artifacts and preserve their separate scope rules.
const index=(rows,label)=>{
 if(!Array.isArray(rows))throw Error('Missing '+label);
 const result=new Map();
 for(const row of rows){
  if(typeof row?.lookupId!=='string'||!row.lookupId||result.has(row.lookupId))throw Error('Invalid or duplicate '+label+' ID');
  result.set(row.lookupId,row);
 }
 return result;
};
const slots=['cleanser','toner','serum','moisturizer','sunscreen'];
const hardGaps=new Set(['manual_approval_review_pending','manual_approval_identity_review','source_conflict_review','explicit_safety_review','alternate_source_conflict_review','canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict','functional_source_conflict_review','functional_identity_review_pending','formula_identity_mismatch','missing_listing_or_formula']);
export function buildUnifiedReviewQueue({formulas,strictReport,strictPlan,basicPlan,legacyReport,strictRegistry,basicRegistry}){
 const evaluations=index(strictReport.results,'strict evaluation'), strictAdded=index(strictPlan.added,'strict proposal');
 const strictQueue=index(strictPlan.reviewQueue,'strict queue'), strictDeferred=index(strictPlan.deferred,'strict deferred');
 const strictBlocked=index(strictPlan.blocked,'strict blocked');
 const basicAdded=index(basicPlan.added,'basic proposal'),basicQueue=index(basicPlan.needsEvidence,'basic queue');
 const practicalResearch=index(basicPlan.practicalResearch??[],'practical research');
 const basicBlocked=index(basicPlan.blocked,'basic blocked'),legacy=index(legacyReport.results,'legacy recheck');
 const existingStrict=index(strictRegistry,'strict registry'),existingBasic=index(basicRegistry.records,'basic registry');
 const basicDeferred=index(basicPlan.priorityQueue.flatMap(g=>g.deferred),'basic deferred');
 const holisticDeferred=index(strictReport.holisticQueue.flatMap(g=>g.deferredReview),'holistic deferred');
 const legacyBasic=index(legacyReport.basicRestorationReviews??[],'legacy basic review');
 const dailyResults=index(basicPlan.dailyReviewResults??[],'daily minimum review');
 const ids=Object.keys(formulas).sort();
 if(evaluations.size!==ids.length||ids.some(id=>!evaluations.has(id)))throw Error('Incomplete formula census');
 for(const map of [strictAdded,basicAdded,strictQueue,basicQueue,strictDeferred,strictBlocked,basicBlocked,basicDeferred,holisticDeferred,practicalResearch]){
  for(const id of map.keys())if(!evaluations.has(id))throw Error('Proposal or queue outside evaluated formulas');
 }
 const rows=ids.map(lookupId=>{
  const f=formulas[lookupId],e=evaluations.get(lookupId),s=strictQueue.get(lookupId),b=basicQueue.get(lookupId),
   sd=strictDeferred.get(lookupId),sb=strictBlocked.get(lookupId),bb=basicBlocked.get(lookupId),
   bd=basicDeferred.get(lookupId),hd=holisticDeferred.get(lookupId),old=legacy.get(lookupId),
   existing=existingStrict.get(lookupId),limited=existingBasic.get(lookupId),daily=dailyResults.get(lookupId);
  const sp=strictAdded.get(lookupId),bp=basicAdded.get(lookupId),pr=practicalResearch.get(lookupId);
  // Cross-check readiness against the exact formula and existing identities.
  // The strict workflow publishes at most one registry proposal at a time;
  // if both routes are ready, strict wins and basic is re-planned afterward.
  if((sp||bp)&&(existing||limited||e.status==='excluded'||!e.formulaHash||sd||
    (sp&&(e.status!=='ready_for_integration'||sp.catalogAudit?.formulaHash!==e.formulaHash))||
    (bp&&bp.formulaHash!==e.formulaHash)))throw Error('Conflicting or stale proposal: '+lookupId);
  const hard=[...(e.gaps??[]),...([bb?.reason,bd?.reason].filter(Boolean))].filter(x=>hardGaps.has(x));
  if((sp||bp)&&hard.length)throw Error('Unresolved identity or safety veto: '+lookupId);
  const routeInfo={strict:{status:e.status,gaps:e.gaps??[],queueGaps:s?.gaps??[],deferred:sd?.reason??null,blocked:sb?.reason??null,holisticGaps:hd?.gaps??[]},
   basic:{missing:b?.missing??[],practicalMissing:pr?.missing??[],blocked:bb?.reason??null,deferred:bd?.reason??null,proposed:!!bp,dailyReason:daily?.reason??null},legacy:old?{status:old.status,gaps:old.gaps,cautionIngredients:old.cautionIngredients??[],functionalLabelStatus:old.functionalLabelStatus??null}:null};
  const common={lookupId,name:f.name,category:f.category,sourceUrl:f.sourceUrl,formulaHash:e.formulaHash??null,routeInfo};
  const row=(lane,reason,missing=[])=>({...common,lane,reason,missing});
  if(old||existing?.catalogAudit?.status==='recheck_hold'){
   if(existing&&limited?.legacyRestoration?.existingId===existing.id&&old?.status==='needs_basic_runtime_validation'&&limited.status==='reviewed_basic'&&limited.formulaHash===e.formulaHash&&!hard.length&&JSON.stringify(legacyBasic.get(lookupId)?.record)===JSON.stringify(limited))
    return row('existing_basic_registry','legacy_basic_restoration_registry');
   return row('legacy_recheck',old?.status??'legacy_report_missing',old?.gaps??[]);
  }
  if(existing)return row(e.status==='existing_reviewed'?'existing_strict':'existing_review',e.status,e.gaps);
  if(limited)return row(limited.status==='reviewed_basic'?'existing_basic_registry':'identity_review',limited.status);
  if(e.status==='excluded')return row('excluded','out_of_scope_or_discontinued',e.gaps);
  if(hard.includes('manual_approval_identity_review'))return row('identity_review','manual_approval_identity_review',[...new Set(hard)]);
  if(hard.length)return row('policy_review','hard_evidence_veto',[...new Set(hard)]);
  if(sp)return row('ready_strict','runtime_validated_proposal');
  if(bp)return row('ready_basic','runtime_validated_proposal');
  if(sd)return row('identity_review',sd.reason);
  if(daily){
   if(daily.reason==='special_use_outside_daily_scope')return row('excluded',daily.reason);
   if(daily.reason==='daily_current_formula_review')return row('collect_basic',daily.reason,['current_verified_formula']);
   if(daily.reason==='official_spf_pa_review')return row('collect_basic',daily.reason,['official_spf_pa']);
   return row('policy_review',daily.reason);
  }
  // A basic-ready product never returns to the strict evidence worklist. When
  // both paths still need evidence, collect once for basic-care first. The raw
  // stricter gaps are retained for later scope upgrades, not erased.
  if(pr&&pr.formulaHash===e.formulaHash)return row('collect_basic','practical_public_evidence_missing',pr.missing);
  if(b&&!bd)return row('collect_basic','basic_evidence_missing',b.missing);
  if(s&&!hd)return row('collect_strict','strict_evidence_missing',s.gaps);
  if(bb||bd||hd||sb)return row('policy_review',bb?.reason??bd?.reason??sb?.reason??'separate_review',hd?.gaps??b?.missing??[]);
  return row('manual_review','no_actionable_route',e.gaps);
 });
 // Count all current hold records, even if a formula is now missing from the
 // verified-formula census. Those records must not silently disappear.
 const legacyOutsideFormula=[...legacy.values()].filter(r=>!evaluations.has(r.lookupId));
 const counts=rows.reduce((a,r)=>(a[r.lane]=(a[r.lane]??0)+1,a),{});
 const byCategory=slots.map(category=>{
  const group=rows.filter(r=>r.category===category);
  const ordered=lane=>group.filter(r=>r.lane===lane).sort((a,b)=>a.missing.length-b.missing.length||a.lookupId.localeCompare(b.lookupId));
  return {category,total:group.length,ready:group.filter(r=>r.lane==='ready_strict'||r.lane==='ready_basic').map(r=>r.lookupId),
   collect:[...ordered('collect_basic'),...ordered('collect_strict')].map(r=>r.lookupId)};
 });
 return {version:'unified-qualification-review-v1',verified:ids.length,counts,byCategory,rows,legacyOutsideFormula,
  overlap:{bothResearch:[...basicQueue.keys()].filter(id=>strictQueue.has(id)).length,basicReadyInStrictResearch:[...basicAdded.keys()].filter(id=>strictQueue.has(id)).length,bothProposed:[...basicAdded.keys()].filter(id=>strictAdded.has(id)).length},
  approvalEffect:'none',productionEffect:'none'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [strictReportPath,strictPlanPath,basicPlanPath,legacyReportPath,output]=process.argv.slice(2);
 if(!output)throw Error('Usage: strict-report strict-proposal basic-proposal legacy-report output');
 const read=p=>JSON.parse(readFileSync(p,'utf8'));
 const report=buildUnifiedReviewQueue({strictReport:read(strictReportPath),strictPlan:read(strictPlanPath),basicPlan:read(basicPlanPath),legacyReport:read(legacyReportPath),
  formulas:read('src/data/verifiedRoutineFormulas.json'),strictRegistry:read('src/data/catalogRecommendationApprovals.json'),basicRegistry:read('src/data/basicCareRecommendationApprovals.json')});
 writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('UNIFIED_QUALIFICATION_REVIEW '+JSON.stringify({verified:report.verified,counts:report.counts,overlap:report.overlap,legacyOutsideFormula:report.legacyOutsideFormula.length}));
}
