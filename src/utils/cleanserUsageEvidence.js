// Deliberately closed vocabulary: a product-specific designation, not the mere
// occurrence of a stage in a multi-product routine, and never inferred from format.
const stageKeys=['firstCleanse','secondCleanse','standalone'];
function readStageLabel(value) {
  const s=String(value??'').normalize('NFKC').trim().replace(/[.!。]+$/u,'').trim();
  if (/^(?:1차\s*세안제|1차\s*세안(?:제로|용으로)\s*사용(?:하세요)?|first[- ]cleans(?:e|er))$/iu.test(s)) return 'firstCleanse';
  if (/^(?:2차\s*세안제|2차\s*세안(?:제로|용으로)\s*사용(?:하세요)?|second[- ]cleans(?:e|er))$/iu.test(s)) return 'secondCleanse';
  if (/^(?:단독\s*세안제|단독\s*세안\s*가능|단독\s*세안으로\s*사용(?:하세요)?|standalone\s*cleanser)$/iu.test(s)) return 'standalone';
  return null;
}
// Complete affirmative product-use instructions, never a bare stage mention.
// This deliberately narrow pattern requires a reviewed quote and consistent value.
function readExplicitFirstSequence(value) {
  const s=String(value??'').normalize('NFKC').trim().replace(/[.!。]+$/u,'').trim();
  return /^적당량을\s*덜어\s*얼굴\s*전체에\s*골고루\s*마사지하듯이\s*문지른\s*후\s*,?\s*미온수\s*또는\s*티슈로\s*닦아내고\s*2차\s*(?:세안합니다|클렌저로\s*세안하여\s*줍니다)$/u.test(s);
}
function readStageEvidence(fact,role,formula,current) {
  const out=Object.fromEntries(stageKeys.map(k=>[k,null]));
  const stageMention=/(?:[12]\s*차\s*(?:세안|클렌저)|단독\s*세안|이중\s*세안|(?:first|second)[- ]cleans|standalone|double\s*cleans)/iu;
  const roleValid=role?.value==='cleansing'&&role.verification==='reviewed'&&role.sourceType==='official_domestic_product_page'&&role.sourceUrl===formula.sourceUrl&&current(role.checkedAt);
  const roleLabel=roleValid?readStageLabel(role.quote):null;
  const quoteSequence=readExplicitFirstSequence(fact.quote);
  const valueSequence=readExplicitFirstSequence(fact.value);
  const directionLabel=quoteSequence?'firstCleanse':readStageLabel(fact.quote);
  const directionValue=valueSequence?'firstCleanse':readStageLabel(fact.value);
  // A sequence needs corroboration on both evidence fields; an unrelated value,
  // conflicting stage or a sequence found only in a normalized value is held.
  if ((quoteSequence||valueSequence)&&(directionLabel!=='firstCleanse'||directionValue!=='firstCleanse')) return out;
  const labels=[roleLabel,directionLabel,directionValue].filter(Boolean);
  // Any unparsed stage-bearing direction is intentionally held rather than
  // treating a preceding/next step or a prohibition as the product's stage.
  if ((stageMention.test(fact.quote)&&!directionLabel)||(stageMention.test(fact.value)&&!directionValue)||
      (roleValid&&stageMention.test(role.quote)&&!roleLabel)||new Set(labels).size!==1) return out;
  // A direction value alone cannot establish a stage without its reviewed quote.
  if (!roleLabel&&!directionLabel) return out;
  out[labels[0]]=true;
  return out;
}

// Separate conditional use cases from unconditional stage labels and performance.
// Only the exact reviewed manufacturer sentences are accepted; no inference from format.
const conditionalKeys=['standaloneSunscreenOnly','secondCleanseAfterMakeup'];
function conditionalLabel(value) {
  const s=String(value??'').normalize('NFKC').trim().replace(/[.!。]+$/u,'').replace(/\s+/gu,' ');
  if(s==='선크림만 바른 날이라면 1회 세안으로 쓰도록 만든 제품입니다')return conditionalKeys[0];
  if(s==='메이크업을 한 날은 클렌징 밤·오일로 먼저 지우고 이 제품으로 마무리하세요')return conditionalKeys[1];
  return null;
}
function readConditionalStage(fact,role,formula,current,stage) {
  const out=Object.fromEntries(conditionalKeys.map(k=>[k,null]));
  if(Object.values(stage).some(v=>v===true))return out;
  const validRole=role?.value==='cleansing'&&role.verification==='reviewed'&&role.sourceType==='official_domestic_product_page'&&role.sourceUrl===formula.sourceUrl&&current(role.checkedAt);
  const r=validRole?conditionalLabel(role.quote):null;
  const q=conditionalLabel(fact.quote),v=conditionalLabel(fact.value);
  // Unparsed stage/condition instructions, including negations, must remain unknown.
  const mentions=/(?:[12]\s*(?:차|회)\s*세안|단독\s*세안|이중\s*세안|선크림만|메이크업을\s*한\s*날|first[- ]cleans|second[- ]cleans|standalone|double\s*cleans)/iu;
  if((mentions.test(fact.quote)&&!q)||(mentions.test(fact.value)&&!v)||(validRole&&mentions.test(role.quote)&&!r))return out;
  if((q||v)&&q!==v)return out;
  for(const key of [r,q].filter(Boolean))out[key]=true;
  return out;
}

// Only use directions attached to the exact current domestic formula. Missing signals are unknown, never false.
function readUsageProfile({lookupId,formula,evidence,hash,now=Date.now()}) {
  if(formula?.category!=="cleanser"||!hash||evidence?.lookupId!==lookupId||evidence?.formulaHash!==hash)return null;
  const current=value=>{const t=Date.parse(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value+'T00:00:00+09:00':value);return Number.isFinite(t)&&t<=now+300000&&now-t<=90*86400000;};
  if(!current(formula.checkedAt)||evidence.unresolvedConflict===true||evidence.observations?.unresolvedConflict===true||evidence.observations?.unresolvedVersionConflict===true||Object.values(evidence.facts??{}).some(x=>x?.unresolvedConflict===true))return null;
  const fact=evidence.facts?.useDirections;
  if(fact?.verification!=="reviewed"||fact.sourceType!=="official_domestic_product_page"||fact.sourceUrl!==formula.sourceUrl||!/^https:\/\//.test(fact.sourceUrl??"")||typeof fact.quote!=="string"||!fact.quote.trim()||typeof fact.value!=="string"||!fact.value.trim()||!current(fact.checkedAt))return null;
  const s=fact.value.normalize("NFKC");
  // Negation or incompatible instructions are not affirmative evidence.
  // A prohibited or explicitly unnecessary step must not become a positive match.
  // When both positive and negative mentions exist, conservatively leave the field unknown.
  const noRinse=/헹굴\s*필요(?:가)?\s*(?:없|없이)|헹구지\s*(?:않|말|마(?:세|시|십|라|요))|씻어\s*내지\s*(?:않|말|마(?:세|시|십|라|요))|(?:물|미온수|온수)\s*없이|no\s*rinse|without\s*rinsing|do\s*not\s*rinse/iu;
  const noFoam=/거품(?:을)?\s*(?:내지\s*(?:않|말|마(?:세|시|십|라|요))|낼\s*필요(?:가)?\s*없)|(?:거품|기포)\s*없이|without\s*(?:foaming|lathering)|do\s*not\s*lather/iu;
  const noEmulsify=/유화(?:를)?\s*(?:하지\s*(?:않|말|마(?:세|시|십|라|요))|할\s*필요(?:가)?\s*없|없이|금지)|without\s*emulsif|do\s*not\s*emulsif/iu;
  const noPad=/화장솜(?:을|은|이)?\s*(?:없이|사용하지\s*(?:않|말|마(?:세|시|십|라|요))|사용\s*금지|사용할\s*필요(?:가)?\s*없)|without\s*(?:a\s*)?cotton\s*pad/iu;
  const noMask=/팩\s*사용\s*(?:금지|불가|하지\s*(?:않|말|마(?:세|시|십|라|요)))|마스크\s*사용\s*(?:금지|불가|하지\s*(?:않|말|마(?:세|시|십|라|요)))|(?:팩|마스크)(?:으로|로)\s*사용하지\s*(?:않|말|마(?:세|시|십|라|요))/iu;
  const noDry=/(?:마른|건조한)\s*얼굴(?:에(?:는|서)?|은)?\s*(?:사용|바르)(?:하지|지)\s*(?:않|말|마(?:세|시|십|라|요))|(?:마른|건조한)\s*얼굴(?:에(?:는)?|은)?\s*사용\s*(?:금지|불가)/u;
  const noWet=/(?:젖은|물기\s*있는)\s*얼굴(?:에(?:는|서)?|은)?\s*(?:사용|바르)(?:하지|지)\s*(?:않|말|마(?:세|시|십|라|요))|(?:젖은|물기\s*있는)\s*얼굴(?:에(?:는)?|은)?\s*사용\s*(?:금지|불가)/u;
  const noMakeup=/메이크업\s*(?:제거|클렌징)(?:용)?(?:이|가|에는)?\s*(?:아니|아닌|아닙|불가|금지|사용하지\s*(?:않|말|마(?:세|시|십|라|요)))|화장\s*제거(?:용)?(?:이|가|에는)?\s*(?:아니|아닌|아닙|불가|금지)/u;
  const noMorning=/아침\s*세안(?:용)?(?:이|가|에는)?\s*(?:아니|아닌|아닙|불가|금지|사용하지\s*(?:않|말|마(?:세|시|십|라|요)))/u;
  const yes=(re,negative)=>negative?.test(s)?null:re.test(s)?true:null;
  const stage=readStageEvidence(fact,evidence.facts?.role,formula,current);
  return {lookupId,formulaHash:hash,sourceUrl:fact.sourceUrl,checkedAt:fact.checkedAt,basis:"reviewed_official_directions",
    application:{dryFace:yes(/마른 얼굴|건조한 얼굴/u,noDry),wetFace:yes(/얼굴(?:과 몸)?을 (?:물로 )?적시|(?:물로 )?얼굴과 몸을 적시|젖은 얼굴/u,noWet),rinse:yes(/헹[굼구궈]|씻어\s*[냄내]|\brinse\b/iu,noRinse),foam:yes(/거품(?:을| 내| 세안)/u,noFoam),emulsify:yes(/유화/u,noEmulsify),cottonPad:yes(/화장솜/u,noPad),maskMode:yes(/팩 사용|마스크 사용/u,noMask)},
    stage,conditionalStage:readConditionalStage(fact,evidence.facts?.role,formula,current,stage),
    claimedPurpose:{makeup:yes(/메이크업 제거|메이크업 클렌징|화장 제거/u,noMakeup),morningWash:yes(/아침 세안|아침은/u,noMorning)},
    performance:{cleansingPower:null,moistureRetention:null,irritationRisk:null,sebumRemoval:null,sunscreenRemoval:null,waterproofRemoval:null,makeupRemoval:null,residue:null,friction:null,pH:null}};
}

module.exports={readUsageProfile};
