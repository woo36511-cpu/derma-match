// Only use directions attached to the exact current domestic formula. Missing signals are unknown, never false.
export function readUsageProfile({lookupId,formula,evidence,hash,now=Date.now()}) {
  if(formula?.category!=="cleanser"||!hash||evidence?.lookupId!==lookupId||evidence?.formulaHash!==hash)return null;
  const fact=evidence.facts?.useDirections;
  if(fact?.verification!=="reviewed"||fact.sourceType!=="official_domestic_product_page"||fact.sourceUrl!==formula.sourceUrl||!/^https:\/\//.test(fact.sourceUrl??"")||typeof fact.quote!=="string"||!fact.quote.trim()||typeof fact.value!=="string"||!fact.value.trim()||!Number.isFinite(Date.parse(fact.checkedAt))||Date.parse(fact.checkedAt)>now+300000||now-Date.parse(fact.checkedAt)>90*86400000)return null;
  const s=fact.value.normalize("NFKC");
  const yes=re=>re.test(s)?true:null;
  return {lookupId,formulaHash:hash,sourceUrl:fact.sourceUrl,checkedAt:fact.checkedAt,basis:"reviewed_official_directions",
    application:{dryFace:yes(/마른 얼굴|건조한 얼굴/u),wetFace:yes(/얼굴(?:과 몸)?을 (?:물로 )?적시|(?:물로 )?얼굴과 몸을 적시|젖은 얼굴/u),rinse:yes(/헹[굼구궈]|씻어[냄내]|씻어냅니다/u),foam:yes(/거품(?:을| 내| 세안)/u),emulsify:yes(/유화/u),cottonPad:yes(/화장솜/u),maskMode:yes(/팩 사용|마스크 사용/u)},
    claimedPurpose:{makeup:yes(/메이크업 제거|메이크업 클렌징|화장 제거/u),morningWash:yes(/아침 세안|아침은/u)},
    performance:{cleansingPower:null,moistureRetention:null,irritationRisk:null,sebumRemoval:null,sunscreenRemoval:null,waterproofRemoval:null,makeupRemoval:null,residue:null,friction:null,pH:null}};
}
