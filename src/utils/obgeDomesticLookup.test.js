import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:4f26dfd3b33ba8b64c3a4f07","moisturizer","150ml","904"],
  ["listed:7665f0a43ad06779f3766393","moisturizer","70ml","543"],
  ["listed:d8b96fd443a2fc8c2973e110","moisturizer","500ml","1248"],
  ["listed:e2a474723c5c255c4bd4fed0","moisturizer","150ml","1274"],
  ["listed:4d8abf07bd8cd51ee38bbc18","moisturizer","150ml","1101"],
])("preserves the OBgE search-only identity %s", (id, category, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오브제",
    brandAlias: "OBgE",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).hostname.replace(/^www\./, "")).toBe("obge.co.kr");
  expect(new URL(item.listingUrl).searchParams.get("product_no")).toBe(sourceProductId);
  expect(["obge.co.kr", "image.oliveyoung.co.kr"]).toContain(new URL(item.image).hostname.replace(/^www\./, ""));
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cream", 5).map(candidate => candidate.id)).not.toContain(id);
});

test.each([
  "listed:d8b96fd443a2fc8c2973e110",
  "listed:e2a474723c5c255c4bd4fed0",
  "listed:4d8abf07bd8cd51ee38bbc18",
])("keeps the OBgE formula %s unavailable without a readable official full declaration", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test("keeps the cleansing sheet searchable without inventing an unverified volume", () => {
  const id = "listed:49f3863ebefe7c3209f79599";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오브제",
    brandAlias: "OBgE",
    category: "cleanser",
    sourceProductId: "21",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(item).not.toHaveProperty("volume");
  expect(new URL(item.listingUrl).hostname.replace(/^www\./, "")).toBe("obge.co.kr");
  expect(new URL(item.listingUrl).searchParams.get("product_no")).toBe("21");
  expect(new URL(item.image).hostname.replace(/^www\./, "")).toBe("obge.co.kr");
  expect(exactRoutineLookupProducts(item.name, "cleanser")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cleanser", 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});

test.each([
  ["listed:0657954cbc13af627b19190e", "serum"],
  ["listed:fc41dbbd2e531298c66b0466", "serum"],
  ["listed:e5181f72c1b72de4bd884bee", "cleanser"],
  ["listed:864e797e5c828d42ed0752c7", "cleanser"],
  ["listed:a34441eaf71b753064b0493f", "moisturizer"],
  ["listed:337b2811fe79b9306b875d03", "toner"],
  ["listed:02db8e3d94675445203f29af", "toner"],
  ["listed:932b792290a6c741156747bc", "toner"],
  ["listed:72e2348cab77150647e477a6", "moisturizer"],
])("keeps the existing OBgE saved lookup %s", (id, category) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오브제", category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
});
