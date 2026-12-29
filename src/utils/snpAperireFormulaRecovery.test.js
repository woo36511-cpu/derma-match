import { createHash } from "crypto";
import archived from "../data/formulaRecheckArchive.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const cases = [
  ["listed:1ac9dab10af34061ab9ad184", "SNP 프렙 살리로닉 토너", "toner", "220ml", 33,
    "4beec78029a5e1f2109e86f4711fcc04413e1bd6c6df1dc8057c4170276647cd"],
  ["lookup:aperire:13", "아페리레 바운싱 루트 오리진 크림", "moisturizer", "45ml", 39,
    "b8ac286f82571f3f8cf969531c0a7e0ef8f7d52c0734b7bd12311f4119be4eab"],
];

test.each(cases)("exposes the reviewed domestic formula on the existing search ID %s", (id, name, category, volume, count, fingerprint) => {
  const product = getRoutineLookupProduct(id);
  const record = formulas[id];
  expect(product).toMatchObject({ id, name, category, volume });
  expect(searchRoutineProducts(name, 30, false, [category]).matches.some(item => item.id === id)).toBe(true);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-29T01:00:00Z"))).toEqual(record);
  expect(record.ingredients).toHaveLength(count);
  expect(hash([name, category, volume, record.sourceUrl, record.ingredients])).toBe(fingerprint);
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

test("preserves the historical Aperire disclosure and exact ingredient order", () => {
  const historical = archived.products["lookup:aperire:13"];
  expect(historical).toMatchObject({ eligibility: "review_only", currentlyActive: true });
  expect(historical.latestRecheck).toMatchObject({
    failureReason: "identity_fields_missing_or_unparseable",
    previousEvidenceHash: "a4dd0de37bbcedbdf562247d52162497cbc621fb223c36f8774b102b4a55e9da",
  });
  const previous = historical.versions[historical.latestRecheck.previousEvidenceHash].previousVerified;
  expect(previous.checkedAt).toBe("2026-12-04T05:49:03.116Z");
  expect(previous.ingredients).toEqual(formulas["lookup:aperire:13"].ingredients);
  expect(formulas["lookup:aperire:13"].checkedAt).toBe("2026-12-28T21:51:06.036Z");
});
