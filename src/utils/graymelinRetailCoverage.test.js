import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:36303b3e7eae5e7cda677340","cleanser","300ml"],
  ["listed:ae4de816b2e3675daca69770","toner","130ml"],
  ["listed:e5db32e20d0e3f407db21f9b","toner","130ml"],
  ["listed:23e1fcdd4f9ebe72381b1633","toner","500ml"],
  ["listed:ee3a602566f1a962e9a9a439","toner","200ml"],
  ["listed:4b739d0dd75e5cecf06084ec","toner","200ml"],
  ["listed:48f4581f941c87d62bdc16cf","toner","500ml"],
  ["listed:67ed0599f2d57b982a375fa9","toner","200ml"],
  ["listed:af1e2d75e6c4feb2a1d14392","toner","150ml"],
  ["listed:64a27466449275eede07dce1","serum","50ml"],
  ["listed:f7845a03adee0db588aa5abc","serum","50ml"],
  ["listed:d9ba95afc626acbaf295cbc4","serum","50ml"],
  ["listed:69b312ecb449199e12591e7c","serum","50ml"],
  ["listed:d028ff169931dbd490afc6be","serum","50ml"],
  ["listed:09ed1532d83ace6cb45e23b4","serum","50ml"],
  ["listed:2ba6ecf28357c4264b64efb8","serum","50ml"],
  ["listed:a718b794bde2b2a549e3bded","serum","50ml"],
  ["listed:ec69f7f73671f44702606c0a","serum","50ml"],
  ["listed:48c035fa8c66b607f7e5edcc","serum","50ml"],
  ["listed:adf6c705d60089fe06eb8284","serum","50ml"],
  ["listed:4e167f24737c0cad515770f6","serum","100ml"],
  ["listed:82e41bbb26e8f5f8893b7322","moisturizer","130ml"],
  ["listed:902a48df8da1c68bc259e437","moisturizer","50g"],
  ["listed:0bf0f3941dc6832ed24c1a20","moisturizer","50g"],
  ["listed:37b6370dbf02a564b2b921dd","moisturizer","50ml"],
  ["listed:c47019634cfc8f6eaac67724","moisturizer","50ml"],
  ["listed:506f6a75fd79863110e300d0","moisturizer","50ml"],
  ["listed:08e3b4de07c618df3fc63191","moisturizer","50ml"],
  ["listed:519760ebe6ac2aa2d68884c1","moisturizer","150ml"],
])("%s resolves an official Korean listing without granting recommendation eligibility", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, brand: "그레이멜린", listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "serum" ? "toner" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
});

test("the existing Graymelin Canola and Greenlight cleansers keep their IDs", () => {
  const canola = getRoutineLookupProduct("lookup:graymelin:234");
  const greenlight = getRoutineLookupProduct("listed:bb90ded0ef08ce5e52a6a4e0");
  expect(searchRoutineProducts(canola.name, 12, false, ["cleanser"]).matches[0]).toBe(canola);
  expect(searchRoutineProducts(greenlight.name, 12, false, ["cleanser"]).matches[0]).toBe(greenlight);
});

test.each([
  ["lookup:graymelin:541", "listed:36303b3e7eae5e7cda677340", "그레이멜린 아르간 폼클렌징 고보습", "cleanser"],
  ["lookup:graymelin:136", "listed:f7845a03adee0db588aa5abc", "그레이멜린 히알루론산 세럼 수분보습", "serum"],
])("the official listing %s resolves to the originally published search ID", (officialId, retailId, officialName, category) => {
  const entry = getRoutineLookupProduct(retailId);
  expect(getRoutineLookupProduct(officialId)).toBe(entry);
  expect(exactRoutineLookupProducts(officialName, category)).toEqual([entry]);
});
