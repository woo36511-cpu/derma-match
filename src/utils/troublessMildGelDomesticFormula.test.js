import { createHash } from "crypto";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("connects the Korean 120ml Troubless gel cleanser to its existing lookup using its exact full-size set component", () => {
  const id = "listed:b51be60b5e4adce3143e95f0";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, volume: "120ml", listingUrl: "https://www.troubless.kr/product/%ED%8A%B8%EB%9F%AC%EB%B8%94%EB%A0%88%EC%8A%A4-%EB%A7%88%EC%9D%BC%EB%93%9C-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80-120ml/32/category/42/display/1/" });
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(publishedFormulas[id]);
  expect(formula.evidenceUrl).toBe("https://troubless.kr/product/%ED%8A%B8%EB%9F%AC%EB%B8%94%EB%A0%88%EC%8A%A4-%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EB%AA%A8%EA%B3%B5-%EC%A7%91%EC%A4%91%EC%BC%80%EC%96%B4-3%EC%A2%85-%EC%84%B8%ED%8A%B8/84/category/63/display/1/");
  expect(formula.ingredients).toHaveLength(32);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("bff1f6b419324e2e798115c4ac18b869860c88300b1f46067e9a7a1e502f05f9");
  expect(getRankedProductCandidates("cleanser", 30).map(candidate => candidate.id)).not.toContain(id);
});
