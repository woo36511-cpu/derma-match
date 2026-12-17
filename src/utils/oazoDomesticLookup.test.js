import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:ea2c80513ba7be45f3316853", "moisturizer", "50ml", "58"],
  ["listed:cd6016a0a638abe866a6ee83", "serum", "30ml", "57"],
])("preserves the OAZO search-only identity %s", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오아조",
    brandAlias: "OAZO",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).hostname).toBe("oazo.kr");
  expect(new URL(item.listingUrl).pathname).toContain(`/${sourceProductId}/`);
  expect(new URL(item.image).hostname).toBe("ecimg.cafe24img.com");
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category === "serum" ? "serum" : "cream", 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toMatchObject({ name: item.name, volume, sourceUrl: item.listingUrl });
});

test("keeps the two existing OAZO Olive Young listings without duplication", () => {
  const existing = [
    getRoutineLookupProduct("listed:ed5e56ca79aa77fe2e253f80"),
    getRoutineLookupProduct("listed:1e1772ebf4ad7bdc705b77b1"),
  ];
  expect(existing).toEqual([
    expect.objectContaining({ brand: "오아조", category: "serum" }),
    expect.objectContaining({ brand: "오아조", category: "moisturizer" }),
  ]);
});
