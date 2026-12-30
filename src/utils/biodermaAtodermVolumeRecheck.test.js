import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import expansion from "../data/routineLookupExpansion.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";
import { relatedBasicCareApprovalConflict } from "./relatedBasicCareApprovalConflict";

const checkedAt = "2026-12-30T10:52:59Z";
const ingredientHash = "e0fdfe52ebe83aceb5f8ac5d8a3d2506f69fb4e1ed51962b7d21a66729f5168e";
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
test.each([
  ["lookup:bioderma:1301", "500ml", "https://www.kurly.com/goods/5081981", "ace64745a0f655d90c6a8f580c6abcbd32e7a39c5d6a1f56710d879999b359bf"],
  ["lookup:bioderma:1391", "200ml", "https://emart.ssg.com/item/itemView.ssg?itemId=1000578874070&salestrNo=6005&siteNo=6001", "765e1a122398d5d5a5d0aa96629c970fbf1a9f73fe4e1b64dbd9cf1f98890ee0"],
])("retains reviewed domestic Atoderm SKU %s, exact fingerprint and separate volume", (id, volume, evidenceUrl, formulaHash) => {
  const product = expansion.products.find(p => p.id === id);
  expect(getRoutineLookupProduct(id).id).toBe(id === "lookup:bioderma:1391" ? 107 : id);
  const formula = readOfficialFormula(null, product, Date.parse(checkedAt));
  expect(formula).toEqual(formulas[id]);
  expect(formula).toMatchObject({volume, evidenceUrl, checkedAt});
  expect(formula.ingredients).toHaveLength(24);
  expect(hash(formula.ingredients)).toBe(ingredientHash);
  expect(hash([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).toBe(formulaHash);
  expect(readOfficialFormula(null, {...product, volume: volume === "200ml" ? "500ml" : "200ml"}, Date.parse(checkedAt))).toBeNull();
  expect(readOfficialFormula(null, {...product, sourceMarket: "US"}, Date.parse(checkedAt))).toBeNull();
  expect(readOfficialFormula(null, {...product, officialUrl: evidenceUrl}, Date.parse(checkedAt))).toBeNull();
});

test("verified 500ml disclosure does not create a duplicate recommendation or bypass the 200ml approval", () => {
  const reviewed = approvals.find(a => a.lookupId === "lookup:bioderma:1391");
  expect(reviewed.catalogAudit.status).toBe("reviewed");
  expect(relatedBasicCareApprovalConflict({lookupId:"lookup:bioderma:1301", formula:formulas["lookup:bioderma:1301"], listing:{brand:"바이오더마"}, approvals:[reviewed], formulas})).toBe("related_existing_formula");
});
