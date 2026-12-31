import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  [
    "listed:c2ebf155cfa0c63265fbaa4e",
    "피토메르 로제비자쥐 젠틀 클렌징 폼",
    "cleanser",
    "150ml"
  ],
  [
    "listed:3b59ff01b5989d3abb35b904",
    "피토메르 아셉트 시카 밀키 크림 클렌저",
    "cleanser",
    "125ml"
  ],
  [
    "listed:500dda5982b7e6ee7871950a",
    "피토메르 올리고마린",
    "toner",
    "250ml"
  ],
  [
    "listed:771e2b39166b3ddb9d44f827",
    "피토메르 이드라 블루 워터세럼",
    "serum",
    "30ml"
  ],
  [
    "listed:cff466d57bd5e5096b51697d",
    "피토메르 올리고퍼 유스크림",
    "moisturizer",
    "50ml"
  ],
  [
    "listed:afc1509e360c4b67bd2e33ac",
    "피토메르 올리고포스 세럼 이드라땅 어드밴스드",
    "serum",
    "50ml"
  ],
  ["listed:7631236b9286801a5ef960e4","피토메르 로제 글로우 비타민 레디언스 플럼핑 크림","moisturizer","50ml"],
  ["listed:573ed9e991e40eddaafea92b","피토메르 펄스 드 메르 롱제비티 크림","moisturizer","50ml"]
])("retains verified Korean Phytomer search-only SKU %s", (id, name, category, volume) => {
  const row = getRoutineLookupProduct(id);
  expect(row).toMatchObject({ id, name, category, volume, listingOnly:true, formulaVerified:false });
  expect(searchRoutineProducts(name+" "+volume, 100, false, [category]).matches.some(x => x.id === id)).toBe(true);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(row))).toBe(row);
  const reviewedIds = new Set(["listed:c2ebf155cfa0c63265fbaa4e","listed:500dda5982b7e6ee7871950a","listed:771e2b39166b3ddb9d44f827","listed:cff466d57bd5e5096b51697d"]);
  if (reviewedIds.has(id)) expect(readOfficialFormula(null,row,Date.parse("2026-12-31T09:48:00Z"))).toEqual(publishedFormulas[id]);
  else expect(readOfficialFormula(null,row)).toBeNull();
  expect(getRankedProductCandidates(category,100).some(x => x.id===id)).toBe(false);
});
test("keeps the existing 30ml retail ID distinct from the official 50ml product", () => {
  expect(getRoutineLookupProduct("listed:3f33c35d41df78b388a9d361")).toBeTruthy();
  expect(getRoutineLookupProduct("listed:afc1509e360c4b67bd2e33ac").volume).toBe("50ml");
});
