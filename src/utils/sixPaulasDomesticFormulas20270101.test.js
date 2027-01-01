import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import archive from "../data/formulaRecheckArchive.json";
import sources from "../data/listedFormulaSources.json";
import { expectExactBasicCareTransition } from "./domesticFormulaApprovalTransitionTestHelper";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  {
    "id": "listed:7f40f00a8658146cec90831a",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 22,
    "formulaHash": "8e4892d608c46b0a6996063ea8313c1731ef9b776647a1f345a0c73171769a09",
    "ingredientHash": "7d57140ffa37262389f9c2a94736e891b05983698203ac0f777ee6c4a5c8c390",
    "checkedAt": "2026-12-31T23:45:50Z"
  },
  {
    "id": "listed:2b284ea5085328917b1903a8",
    "category": "toner",
    "volume": "190ml",
    "count": 27,
    "formulaHash": "a27fb9d30ed8df81e4373cd064499c73866cbef40da59e5e7f620a36ebb9046a",
    "ingredientHash": "64e1e7d75bcc3e43780c2f2a3920b2628ddfec1c0815032f6e9c1dbe7f49c7c0",
    "checkedAt": "2026-12-31T23:45:50Z"
  },
  {
    "id": "listed:d1dd1f9dc0b488f1c4eaca61",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 55,
    "formulaHash": "4a80cd80673d59127be8af51378ac77588bcd6c24f60edd1d2f539f4bab89253",
    "ingredientHash": "8b1f6f90ed3e94db15fec09afffc31791686eee3c5f21e39d3e3b404d8e00632",
    "checkedAt": "2026-12-31T23:45:50Z"
  },
  {
    "id": "listed:adc0319db96345978d96be8b",
    "category": "moisturizer",
    "volume": "60ml",
    "count": 28,
    "formulaHash": "9fdc151dd8b803a7402c66a55c7bb24b8753fd194ce7a8e95721c160b480b193",
    "ingredientHash": "f5260fb64cdee6e5de2739dc5a342ff518e9be37bca516332427d1ed447aab17",
    "checkedAt": "2026-12-31T23:45:50Z"
  },
  {
    "id": "listed:6f2763773eb3d933255ed3d0",
    "category": "moisturizer",
    "volume": "60ml",
    "count": 35,
    "formulaHash": "8d26184e0f216dedec5b16570a71481a4e358ce96a658bb6160c326123b6d06e",
    "ingredientHash": "f0a93a39b9b8b6f27936b6a7b883b7a21e1e86ee506bdd1abcb688c7df2cd7cd",
    "checkedAt": "2026-12-31T23:45:50Z"
  },
  {
    "id": "listed:12597ebfb39bbde23df2ac81",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 29,
    "formulaHash": "14cfec654bfee42c37d77102fc9a8bb9f4c978e4c829a46048bf1ed0cfe269e4",
    "ingredientHash": "1d1ed4ffe6370530336d8b85dee65eef9a6bf3ebb7e4164f939c7cbb363ae30b",
    "checkedAt": "2026-12-31T23:45:50Z"
  }
];
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

const disputedId = "listed:2b284ea5085328917b1903a8";

function expectExactFormulaAndLookup({id, category, volume, count, formulaHash, ingredientHash, checkedAt}, formula) {
  const product = getRoutineLookupProduct(id);
  const source = sources[id];
  const now = Date.parse(checkedAt);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false, officialUrl: source.officialUrl, sourceProductId: source.sourceProductId });
  expect(exactRoutineLookupProducts(formula.name, category)).toContain(product);
  expect(searchRoutineProducts(formula.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formula.checkedAt).toBe(checkedAt);
  expect(formula.ingredients).toHaveLength(count);
  expect(hash(formula.ingredients)).toBe(ingredientHash);
  expect(hash([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).toBe(formulaHash);
  return { product, now };
}

async function expectRestrictedLookupPaths({id, category}, product, now) {
  expect(readOfficialFormula(null, product, now - 300_001)).toBeNull();
  expect(readOfficialFormula(null, {...product, volume: "999ml"}, now)).toBeNull();
  expect(readOfficialFormula(null, {...product, sourceMarket: "US"}, now)).toBeNull();
  const slot = category === "moisturizer" ? "cream" : category;
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(slot, level).some(p => p.id === id)).toBe(false);
  await expectExactBasicCareTransition(id, slot, formulas[id]);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
}

test.each(reviewed.filter(({id}) => id !== disputedId))(
  "preserves the exact domestic ordered formula and lookup identity for $id",
  async review => {
    const formula = formulas[review.id];
    const { product, now } = expectExactFormulaAndLookup(review, formula);
    expect(readOfficialFormula(null, product, now)).toEqual(formula);
    await expectRestrictedLookupPaths(review, product, now);
  }
);

test("preserves the disputed toner lookup identity and the exact archived formula", async () => {
  const review = reviewed.find(({id}) => id === disputedId);
  const { id } = review;
  const held = archive.products[id];
  const formula = held.versions[held.latestRecheck.previousEvidenceHash].previousVerified;
  const { product, now } = expectExactFormulaAndLookup(review, formula);
  expect(held.eligibility).toBe("review_only");
  expect(held.currentlyActive).toBe(false);
  expect(held.latestRecheck.failureReason).toBe("ingredient_declarations_conflicting");
  expect(held.latestRecheck.attemptedAt).toBe("2027-01-01T06:49:00Z");
  expect(held.latestRecheck.previousEvidenceHash).toBe(hash(formula));
  expect(held.reviewEvidence.alternateDisclosureUrl).toBe("https://www.ssg.com/item/itemView.ssg?itemId=1000602499830");
  expect(Object.hasOwn(formulas, id)).toBe(false);
  expect(readOfficialFormula(null, product, now)).toBeNull();
  expect(readOfficialFormula(null, product, Date.parse(held.latestRecheck.attemptedAt))).toBeNull();
  await expectRestrictedLookupPaths(review, product, now);
});
