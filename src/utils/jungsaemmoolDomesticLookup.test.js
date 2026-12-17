import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  [
    "listed:82ea0a29729332006725",
    "정샘물 에센셜 물 마이크로 딥 클렌징 폼",
    "200ml",
    "2240098"
  ],
  [
    "listed:e282a1c6f5929de6be08",
    "정샘물 에센셜 물 무스 폼 클렌저",
    "150ml",
    "2227019"
  ]
];

test.each(products)("keeps Jungsaemmool cleanser %s searchable and outside recommendations", (id, name, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, volume, category: "cleanser", listingOnly: true });
  expect(new URL(product.listingUrl).searchParams.get("branduid")).toBe(sourceProductId);
  expect(searchRoutineProducts(name, 20, false, ["cleanser"]).matches).toContain(product);
  expect(searchRoutineProducts(name, 20, false, ["toner"]).matches).not.toContain(product);
  expect(exactRoutineLookupProducts(name, "cleanser")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("cleanser", 20).map((row) => row.id)).not.toContain(id);
});
