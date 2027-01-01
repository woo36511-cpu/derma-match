import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:ed7d8b756386194e62e30582",
    "name": "OOTD 다크 스팟 비타민C 클렌징 젤",
    "volume": "250ml",
    "category": "cleanser",
    "sourceUrl": "https://ootdbeauty.kr/product/new-%EB%8B%A4%ED%81%AC-%EC%8A%A4%ED%8C%9F-%EB%B9%84%ED%83%80%EB%AF%BCc-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%A0%A4-250ml/268/category/47/display/1/",
    "evidenceUrl": "https://ootdbeauty.kr/detail/06_Cleansing/OS_CL010_Dark-Spot-Vitamin-C-Cleansing-gel-250ml/05.jpg",
    "checkedAt": "2027-01-01T07:50:57Z",
    "count": 27,
    "ingredientHash": "88d017f0d4fa3efcc90d8b86cbef6c43a41212987ec56be871c5fa4a567ee0da",
    "formulaHash": "f7429b072a9dfedb9bab545294051a4dcfbe5344f198f718497093f6bcd67f8d"
  },
  {
    "id": "listed:2c8ed5ce958b42db0ad6c191",
    "name": "OOTD 클래리파잉 나이아신아마이드 세럼",
    "volume": "50ml",
    "category": "serum",
    "sourceUrl": "https://ootdbeauty.kr/product/%ED%81%B4%EB%9E%98%EB%A6%AC%ED%8C%8C%EC%9E%89-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-%EC%84%B8%EB%9F%BC-50ml/110/category/55/display/1/",
    "evidenceUrl": "https://ootdbeauty.kr/detail/02_Face-Care/OS_SE007_Clarifying-Niacinamide-Serum/04_1.jpg",
    "checkedAt": "2027-01-01T07:50:57Z",
    "count": 22,
    "ingredientHash": "d219e6098bdcc1cc4e9d48a76077194fb6aa013b58ae67b6144f403686b13d67",
    "formulaHash": "62d2fab377f598187f1337ba6359d959537f872cfac2defd13820376c096d564"
  },
  {
    "id": "listed:24d2ca886cc938225b5f7b8c",
    "name": "OOTD 스네일 뮤신 리프팅 크림",
    "volume": "100ml",
    "category": "moisturizer",
    "sourceUrl": "https://ootdbeauty.kr/product/%EC%8A%A4%EB%84%A4%EC%9D%BC-%EB%AE%A4%EC%8B%A0-%EB%A6%AC%ED%94%84%ED%8C%85-%ED%81%AC%EB%A6%BC-100ml/66/category/47/display/1/",
    "evidenceUrl": "https://ootdbeauty.kr/detail/02_Face-Care/OS_CR006_Snail-Mucin-Lifting-Cream/05.jpg",
    "checkedAt": "2027-01-01T07:50:57Z",
    "count": 27,
    "ingredientHash": "fd1d247a48c60490210c609bfe0419418c76d99870d104f567a3fdf33f9a0aca",
    "formulaHash": "d9af80e43dd953931b4a3d41e0f2ef29359897b3ce107da8c2134f0d0b8974f9"
  },
  {
    "id": "lookup:fully:463",
    "name": "풀리 포어 펩타이드 피지 멜팅 크림 투 오일",
    "volume": "50ml",
    "category": "cleanser",
    "sourceUrl": "https://full-y.co.kr/product/%ED%8F%AC%EC%96%B4-%ED%8E%A9%ED%83%80%EC%9D%B4%EB%93%9C-%ED%94%BC%EC%A7%80-%EB%A9%9C%ED%8C%85-%ED%81%AC%EB%A6%BC-%ED%88%AC-%EC%98%A4%EC%9D%BC-50ml/463/",
    "evidenceUrl": "https://full-y.co.kr/product/%ED%8F%AC%EC%96%B4-%ED%8E%A9%ED%83%80%EC%9D%B4%EB%93%9C-%ED%94%BC%EC%A7%80-%EB%A9%9C%ED%8C%85-%ED%81%AC%EB%A6%BC-%ED%88%AC-%EC%98%A4%EC%9D%BC-50ml/463/",
    "checkedAt": "2027-01-01T08:50:20Z",
    "count": 49,
    "ingredientHash": "05acd3052cd0551fbe923c057a6f5ccf137acb926109960fdf5c946aee93b855",
    "formulaHash": "db63ecfe96fd406c05a99926a944df1aeb4481d9ca88dc8543b1cf7f69d382b9"
  }
];
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

test.each(rows)("keeps exact domestic formula, ID, and unapproved state for $id", row => {
  const item = getRoutineLookupProduct(row.id);
  expect(item).toMatchObject({ id: row.id, name: row.name, volume: row.volume, category: row.category, officialUrl: row.sourceUrl });
  expect(searchRoutineProducts(row.name, 30, false, [row.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const formula = readOfficialFormula(null, item, Date.parse(row.checkedAt));
  expect(formula).toEqual(formulas[row.id]);
  expect(formula.evidenceUrl).toBe(row.evidenceUrl);
  expect(formula.ingredients).toHaveLength(row.count);
  expect(hash(formula.ingredients)).toBe(row.ingredientHash);
  expect(hash([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).toBe(row.formulaHash);
  expect(readOfficialFormula(null, { ...item, volume: "999ml" }, Date.parse(row.checkedAt))).toBeNull();
  expect(readOfficialFormula(null, { ...item, sourceMarket: "US" }, Date.parse(row.checkedAt))).toBeNull();
  expect(JSON.stringify(basicApprovals)).not.toContain(row.id);
  expect(JSON.stringify(generalApprovals)).not.toContain(row.id);
  expect(getRankedProductCandidates(row.category === "moisturizer" ? "cream" : row.category, 30).some(p => p.id === row.id)).toBe(false);
});

test("retains the exact label amounts and independent OOTD unit-mismatch hold", () => {
  expect(formulas["lookup:fully:463"].ingredients).toContain("다이펩타이드-15 (10,000ppb)");
  expect(formulas["lookup:fully:463"].ingredients).toContain("팔미토일트라이 펩타이드-5 (50ppb)");
  expect(formulas["listed:de41d7aab0552ac14e09757a"]).toBeUndefined();
  expect(formulas["listed:2b284ea5085328917b1903a8"]).toBeUndefined();
});
