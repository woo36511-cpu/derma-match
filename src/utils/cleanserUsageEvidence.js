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
  return {lookupId,formulaHash:hash,sourceUrl:fact.sourceUrl,checkedAt:fact.checkedAt,basis:"reviewed_official_directions",
    application:{dryFace:yes(/마른 얼굴|건조한 얼굴/u,noDry),wetFace:yes(/얼굴(?:과 몸)?을 (?:물로 )?적시|(?:물로 )?얼굴과 몸을 적시|젖은 얼굴/u,noWet),rinse:yes(/헹[굼구궈]|씻어\s*[냄내]|\brinse\b/iu,noRinse),foam:yes(/거품(?:을| 내| 세안)/u,noFoam),emulsify:yes(/유화/u,noEmulsify),cottonPad:yes(/화장솜/u,noPad),maskMode:yes(/팩 사용|마스크 사용/u,noMask)},
    claimedPurpose:{makeup:yes(/메이크업 제거|메이크업 클렌징|화장 제거/u,noMakeup),morningWash:yes(/아침 세안|아침은/u,noMorning)},
    performance:{cleansingPower:null,moistureRetention:null,irritationRisk:null,sebumRemoval:null,sunscreenRemoval:null,waterproofRemoval:null,makeupRemoval:null,residue:null,friction:null,pH:null}};
}

module.exports={readUsageProfile};
