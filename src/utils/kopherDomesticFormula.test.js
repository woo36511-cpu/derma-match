import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:f43f0f24c13dc2fd3def5313",
    "volume": "200ml",
    "category": "cleanser",
    "listingUrl": "https://kopher.co.kr/product/%ED%81%90%EB%A6%AC%ED%8E%98%EC%96%B4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%ED%8C%85-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%B0%80%ED%81%AC-200ml/236/category/152/display/1/",
    "count": 60,
    "hash": "448b0e4c87f96de86ceee02b661f56ef42ed0966ab084a1063133be9b0453eaf"
  },
  {
    "id": "listed:448902b325999e9466252262",
    "volume": "200ml",
    "category": "toner",
    "listingUrl": "https://kopher.co.kr/product/%EA%B8%80%EB%A1%9C%EC%9A%B0%EC%BC%80%EC%96%B4-b3-%ED%86%A0%EB%84%88-200ml/203/category/152/display/1/",
    "count": 40,
    "hash": "0039d07e1bb84867b2a966cbbd70761b1c9a746768e622a55b0c41fecf097ab9"
  },
  {
    "id": "listed:a6d543b36c3f02cd26ae2f41",
    "volume": "29g",
    "category": "serum",
    "listingUrl": "https://kopher.co.kr/product/%EB%A3%A8%EB%AF%B8%EB%84%88%EC%8A%A4-%EB%93%80%EC%9D%B4-%EC%84%B8%EB%9F%BC-29g/247/category/152/display/1/",
    "count": 58,
    "hash": "6ed993d6d6d22a06fa8bfe4d75cc877f4cafa39d76291feb567342d572bc0832"
  },
  {
    "id": "listed:af79771b62531b11cf43fa2f",
    "volume": "200ml",
    "category": "moisturizer",
    "listingUrl": "https://kopher.co.kr/product/%ED%81%90%EB%A6%AC%ED%8E%98%EC%96%B4-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%EC%97%90%EB%A9%80%EC%A0%BC-200ml/139/category/152/display/1/",
    "count": 85,
    "hash": "4cf7bd7c945d92857531d223bb63b9776b58937989ce01517499f409689df542"
  }
];

test.each(rows)("preserves the exact Korean KOPHER disclosure and search identity for $id", ({id,volume,category,listingUrl,count,hash}) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,volume,category,listingUrl});
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(formulas[id]);
  expect(formula.evidenceUrl).toBe(listingUrl);
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  expect(getRankedProductCandidates(category,30).map(candidate=>candidate.id)).not.toContain(id);
});
