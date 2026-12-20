// Shared *hard* vetoes, not a replacement for any route's fit or use review.
// Unknown measurements and ordinary ingredient warnings are not adverse events.
const explicitConflict=e=>e?.unresolvedConflict===true||e?.unresolvedVersionConflict===true||
 Object.values(e?.facts??{}).some(x=>x?.unresolvedConflict===true);
const adverse=o=>o?.confirmedAdverseReaction===true||o?.unresolvedSafetySignal===true||o?.confirmedSafetyIssue===true||
 /confirmed_adverse|safety_hold|formula_conflict|source_conflict/iu.test(String(o?.status??''));
function qualificationEvidenceBlocker(e){
 if(explicitConflict(e)||explicitConflict(e?.observations))return 'source_conflict_review';
 if(adverse(e)||adverse(e?.observations))return 'explicit_safety_review';
 return null;
}
module.exports=qualificationEvidenceBlocker;
