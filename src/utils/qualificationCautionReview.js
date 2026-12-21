// An ordinary, formula-confirmed ingredient declaration is not an observed
// adverse reaction. Only explicitly recognized descriptive notes are promoted
// to this warning class. Arbitrary or mixed safety notes remain review-only.
const clean=x=>String(x??'').normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'');
const ordinary=/^(?:향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|citral|geraniol|eugenol|coumarin|에탄올|변성알코올|alcohol denat\.?)$/iu;
const ordinaryCautionIngredients=ingredients=>[...new Set((Array.isArray(ingredients)?ingredients:[]).map(clean).filter(x=>ordinary.test(x)))];
const key=x=>clean(x).toLowerCase();
function classifyCautionNotes({formula,evidence}={}){
 const notes=[evidence?.cautionSignal,evidence?.observations?.cautionSignal].filter(x=>x!=null);
 if(!notes.length)return {status:'none',ingredients:[]};
 const actual=ordinaryCautionIngredients(formula?.ingredients),declared=[];
 for(const note of notes){
  // Match the recorded observation format, not arbitrary text containing
  // "향료". Require precisely the stated ingredient(s) in this formula.
  const normalized=typeof note==='string'?note.normalize('NFKC').trim():'';
  const match=/^기존 검수 기록에 (.+) 표시; 실제 자극도 미확인$/u.exec(normalized)
    || /^(.+) 표시; 농도·실제 내약성 미확인$/u.exec(normalized);
  if(!match)return {status:'unresolved_review',ingredients:[]};
  const names=match[1].split(/[,·]/u).map(x=>x.trim());
  if(!names.length||names.some(x=>!ordinary.test(x)||!actual.some(y=>key(y)===key(x))))return {status:'unresolved_review',ingredients:[]};
  declared.push(...actual.filter(y=>names.some(x=>key(y)===key(x))));
 }
 return {status:'ordinary_warning',ingredients:[...new Set(declared)]};
}
module.exports={ordinaryCautionIngredients,classifyCautionNotes,isOrdinaryCautionIngredient:x=>ordinary.test(clean(x))};
