import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:6989ab6b8ef655581ea8709f","toner","200ml","9"],
  ["listed:316f83acec575d8b20627c37","serum","100ml","11"],
  ["listed:37e1000f89fb8e16f2db12e5","moisturizer","65ml","12"],
  ["listed:0ba6c22284a968c2e019835b","cleanser","120ml","13"],
  ["listed:8be9553eae671211f1d98a43","toner","200ml","189"],
  ["listed:63be833e17959ba29bbae9f6","moisturizer","65ml","190"],
  ["listed:9c2c5f957f76a17b22fefb1e","serum","100ml","191"],
  ["listed:e1b95d51454ec369fd9ee363","toner","200ml","192"],
  ["listed:43e8fde2b5994800e1aa20db","moisturizer","65ml","193"],
  ["listed:cdfaf03b370b882f0d92413b","serum","100ml","194"],
  ["listed:a1afdd69a3fa99842f0b9b6c","moisturizer","50ml","341"],
  ["listed:996adc623f139631d3afa67c","moisturizer","30ml","365"],
])("preserves the OFBASE search-only identity %s", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오브베이스",
    brandAlias: "OFBASE",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).hostname.replace(/^www\./, "")).toBe("ofbase.co.kr");
  expect(new URL(item.image).hostname).toBe("www.ofbase.co.kr");
  expect(new URL(item.listingUrl).pathname).toContain(`/${sourceProductId}/`);
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});

test.each([
  ["listed:a47361f8ada5a8000da89e5c", "cleanser"],
  ["listed:2c2907e8fd142b42fc38251c", "cleanser"],
])("keeps the existing OFBASE saved lookup %s", (id, category) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오브베이스", category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
});
