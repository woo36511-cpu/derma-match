import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:8ce896215126c9495f2751ee","cleanser","200ml","46"],
  ["listed:9de348ba55c90ee466d93f41","serum","30ml","44"],
  ["listed:a4fea509a8f90e6e6b1aa55f","moisturizer","50ml","43"],
  ["listed:16d38f5d8960917c8b07f2d0","serum","50ml","12"],
  ["listed:b83a5654d5363f2d8305f426","moisturizer","50ml","13"],
])("preserves the Onul31 search-only identity %s", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오늘31",
    brandAlias: "ONUL31",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).hostname.replace(/^www\./, "")).toBe("onul31.co.kr");
  expect(new URL(item.image).hostname).toBe("ecimg.cafe24img.com");
  expect(new URL(item.listingUrl).pathname).toContain(`/${sourceProductId}/`);
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});

test.each([
  ["listed:ff654067af86071a330f4c83", "moisturizer"],
  ["listed:ffda3e8fe77b5968b0a45237", "toner"],
])("keeps the existing Onul31 saved lookup %s", (id, category) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오늘31", category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
});
