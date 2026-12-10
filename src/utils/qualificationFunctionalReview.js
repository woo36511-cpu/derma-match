// Conservative routing signal only: a positive functional declaration without a
// verified specific scope needs separate review; this is not proof of efficacy.
// Explicit negative labels and unknown status do not constitute a positive declaration.
const fields=['functionalLabel','functionalClaim','officialFunctional','officialFunctionality','officialClaim'];
const positive=/기능성\s*(?:화장품\s*)?심사\s*(?:\(\s*또는\s*보고\s*\)|(?:또는|\/)\s*보고)?\s*(?:를\s*)?(?:필함|완료|표시)/iu;
// A named positive scope also needs review, even when another disclosure conflicts.
const explicitScope=/(?:미백|주름\s*개선|자외선\s*차단|여드름\s*완화|이중|2중)\s*기능성|기능성\s*(?:화장품\s*)?[:：]?\s*(?:미백|주름\s*개선|자외선\s*차단|여드름\s*완화)/iu;
const negative=/(?:필함|완료|표시)\s*(?:\/|:|：)?\s*(?:N(?:\/A)?|무|아니오|해당\s*(?:사항\s*)?없음)(?:\s|$|[.,;])/iu;
const caution=/^(?:코직애씨드|코직산|kojic acid|바쿠치올|bakuchiol)$/iu;
function requiresFunctionalScopeReview(observations={}) {
 return fields.some(k=>typeof observations[k]==='string'&&observations[k].normalize('NFKC').split(/[;\n]/u).some(clause=>explicitScope.test(clause)||(positive.test(clause)&&!negative.test(clause))));
}
function additionalActiveReview(ingredients) {
 return Array.isArray(ingredients)&&ingredients.some(x=>caution.test(String(x).normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'')));
}
module.exports={requiresFunctionalScopeReview,additionalActiveReview};
