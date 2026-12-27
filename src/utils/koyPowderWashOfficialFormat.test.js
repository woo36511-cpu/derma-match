import officialFormats from "../data/cleanserOfficialFormats.json";
import { classifyCleanser } from "./cleanserTaxonomy";
import { getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("KOY 35g powder wash has exact official format evidence without recommendation promotion", () => {
  const id = "listed:b821c9bdac02d74a1d2f7bc6";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name: "코이 솔리드 마이크로 파우더워시", volume: "35g", category: "cleanser", listingUrl: officialFormats[id].sourceUrl });
  expect(classifyCleanser(product)).toEqual({ subCategory: "powder", classificationBasis: "official_format_reviewed" });
  expect(classifyCleanser({ ...product, volume: "70g" }).classificationBasis).not.toBe("official_format_reviewed");
  expect(officialFormats[id].approvalEffect).toBe("none");
  expect(getRankedProductCandidates("cleanser", 30).map(p => p.id)).not.toContain(id);
});
