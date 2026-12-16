import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:7de249c52ef107e5ba8e61eb", "A000000170690", "oliveyoung.co.kr"],
  ["listed:7e3daa13ebebcd8996ed880b", "A000000126471", "oliveyoung.co.kr"],
  ["listed:d873b5c794e499112d54b8c9", "4640622155", "gmarket.co.kr"],
])("keeps Eucerin listing %s searchable and available to saved routines", (id, sourceProductId, sourceHost) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    category: "moisturizer",
    volume: "50ml",
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(product.listingUrl).hostname).toContain(sourceHost);
  expect(product.image).toContain(sourceProductId);
  expect(exactRoutineLookupProducts(product.name, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cream", 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});

test("preserves existing Eucerin cleanser, toner, serum, and moisturizer listings", () => {
  expect(getRoutineLookupProduct("listed:1f98b97ee721538cd8f6c8a1")).toMatchObject({ category: "cleanser" });
  expect(getRoutineLookupProduct("listed:6274439c932276b1887c7897")).toMatchObject({ category: "toner" });
  expect(getRoutineLookupProduct("listed:206e67e39039d91b7d99bb10")).toMatchObject({ category: "serum" });
  expect(getRoutineLookupProduct("listed:61e1c325fcc655543fb59a91")).toMatchObject({ category: "moisturizer" });
});
