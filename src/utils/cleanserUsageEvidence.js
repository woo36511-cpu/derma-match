// Only use directions attached to the exact current domestic formula. Missing signals are unknown, never false.
function readUsageProfile({lookupId,formula,evidence,hash,now=Date.now()}) {
  if(formula?.category!=="cleanser"||!hash||evidence?.lookupId!==lookupId||evidence?.formulaHash!==hash)return null;
  const current=value=>{const t=Date.parse(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value+'T00:00:00+09:00':value);return Number.isFinite(t)&&t<=now+300000&&now-t<=90*86400000;};
  if(!current(formula.checkedAt)||evidence.unresolvedConflict===true||evidence.observations?.unresolvedConflict===true||evidence.observations?.unresolvedVersionConflict===true||Object.values(evidence.facts??{}).some(x=>x?.unresolvedConflict===true))return null;
  const fact=evidence.facts?.useDirections;
  if(fact?.verification!=="reviewed"||fact.sourceType!=="official_domestic_product_page"||fact.sourceUrl!==formula.sourceUrl||!/^https:\/\//.test(fact.sourceUrl??"")||typeof fact.quote!=="string"||!fact.quote.trim()||typeof fact.value!=="string"||!fact.value.trim()||!current(fact.checkedAt))return null;
  const s=fact.value.normalize("NFKC");
  // Negation or incompatible instructions are not affirmative evidence.
  const noRinse=/헹굴\s*필요\s*(?:없|없이)|헹구지\s*(?:않|말)|씻어\s*내지\s*(?:않|말)|(?:물|미온수|온수)\s*없이|no\s*rinse|without\s*rinsing/iu;
  const yes=re=>re.test(s)?true:null;
  const rinse=noRinse.test(s)?null:yes(/헹[굼구궈]|씻어\s*[냄내]|\brinse\b/iu);
  return {lookupId,formulaHash:hash,sourceUrl:fact.sourceUrl,checkedAt:fact.checkedAt,basis:"reviewed_official_directions",
    application:{dryFace:yes(/마른 얼굴|건조한 얼굴/u),wetFace:yes(/얼굴(?:과 몸)?을 (?:물로 )?적시|(?:물로 )?얼굴과 몸을 적시|젖은 얼굴/u),rinse,foam:/거품(?:을)?\s*(?:내지\s*않|낼\s*필요\s*없)/u.test(s)?null:yes(/거품(?:을| 내| 세안)/u),emulsify:yes(/유화/u),cottonPad:yes(/화장솜/u),maskMode:yes(/팩 사용|마스크 사용/u)},
    claimedPurpose:{makeup:yes(/메이크업 제거|메이크업 클렌징|화장 제거/u),morningWash:yes(/아침 세안|아침은/u)},
    performance:{cleansingPower:null,moistureRetention:null,irritationRisk:null,sebumRemoval:null,sunscreenRemoval:null,waterproofRemoval:null,makeupRemoval:null,residue:null,friction:null,pH:null}};
}

module.exports={readUsageProfile};
