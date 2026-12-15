import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:fbea9bd44eb72b2222d3d4f7", "cleanser", "150ml", "183"],
  ["listed:b70ba378315696f06a266c32", "cleanser", "180ml", "381"],
  ["listed:53e20d1013c95a1d6cb063b3", "cleanser", "200ml", "458"],
  ["listed:9c5e5ebda6e1cd9212190005", "cleanser", "200ml", "598"],
  ["listed:4dfe006dadcd3fc595a6fd91d", "toner", "150ml", "276"],
])("preserves domestic OHUI search and routine identity for %s", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오휘",
    brandAlias: "OHUI",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  const source = new URL(item.listingUrl);
  expect(source.hostname).toBe("ohui.com");
  expect(source.pathname).toContain(`/${sourceProductId}/category/`);
  expect(new URL(item.image).protocol).toBe("https:");
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category, 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
