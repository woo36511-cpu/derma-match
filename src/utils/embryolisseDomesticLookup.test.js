import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:4891e935ee1b0dc4a3b8f412", "toner", "200ml", "16"],
  ["listed:be836a474b392cb7c5243294", "moisturizer", "75ml", "14"],
])(
  "preserves the Embryolisse search-only identity %s",
  (id, category, volume, sourceProductId) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({
      id,
      brand: "엠브리올리스",
      category,
      volume,
      sourceProductId,
      listingOnly: true,
      formulaVerified: false,
    });
    expect(new URL(item.listingUrl).origin).toBe("https://embryolissekorea.com");
    expect(new URL(item.image).origin).toBe("https://embryolissekorea.com");
    expect(new URL(item.listingUrl).pathname).toContain(`/${sourceProductId}/`);
    expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(getRankedProductCandidates(category, 5).map(candidate => candidate.id)).not.toContain(id);
    expect(readOfficialFormula(null, item)).toBeNull();
  },
);
