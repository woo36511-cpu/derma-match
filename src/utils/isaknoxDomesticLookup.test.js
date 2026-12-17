import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:f70e1e15d20ef1f46ee85d13", "ACM60873", "cleanser", "130ml"],
  ["listed:7bb14bfac503628db11b6433", "ACM60877", "serum", "50ml"],
  ["listed:9c3f7ab3818bb0f10c0969ea", "ACM60876", "toner", "160ml"],
  ["listed:4c35062be8a77d5f1fa3c0c6", "ACM60881", "moisturizer", "50ml"],
  ["listed:75c8cd0ba596ef6af72ed554", "ACMABVV1", "moisturizer", "50ml"],
])("keeps the official ISAKNOX listing %s searchable without recommendation eligibility", (id, sourceProductId, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, category, listingOnly: true, formulaVerified: false, ...(volume ? { volume } : {}) });
  expect(new URL(product.listingUrl).searchParams.get("pid")).toBe(sourceProductId);
  expect(new URL(product.image).hostname).toBe("www.careshop.co.kr");
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("connects the domestic ISAKNOX 160ml toner without changing its listing", () => {
  const product = getRoutineLookupProduct("listed:9c3f7ab3818bb0f10c0969ea");
  expect(product.listingUrl).toBe("https://www.isaknox.co.kr/product/view.jsp?cid1=2&cid2=5&pid=ACM60876");
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({
    name: product.name,
    category: "toner",
    volume: "160ml",
    sourceUrl: "https://www.ssg.com/item/itemView.ssg?itemId=1000594599214",
  });
  expect(formula.ingredients).toHaveLength(38);
  const serialized = JSON.stringify(formula.ingredients);
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(2091186265);
  expect(readOfficialFormula(null, { ...product, volume: "100ml" })).toBeNull();
});

test("connects the domestic ISAKNOX 50ml Tramide cream without changing its listing", () => {
  const product = getRoutineLookupProduct("listed:75c8cd0ba596ef6af72ed554");
  expect(product.listingUrl).toBe("https://www.isaknox.co.kr/product/view.jsp?cid1=1&cid2=E&pid=ACMABVV1");
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({
    name: product.name,
    category: "moisturizer",
    volume: "50ml",
    sourceUrl: "https://www.hddfs.com/shop/gd/dtl/goos.do?onlnGoosCd=56220250099101",
  });
  expect(formula.ingredients).toHaveLength(77);
  const serialized = JSON.stringify(formula.ingredients);
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(590824110);
  expect(readOfficialFormula(null, { ...product, volume: "30ml" })).toBeNull();
});

test.each([
  "listed:f70e1e15d20ef1f46ee85d13",
  "listed:7bb14bfac503628db11b6433",
  "listed:4c35062be8a77d5f1fa3c0c6",
])("keeps the unverified ISAKNOX formula %s unavailable", lookupId => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(lookupId))).toBeNull();
});
