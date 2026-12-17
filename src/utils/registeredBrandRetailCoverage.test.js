import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:05b42660e50eea108a2b61c7", 39, "하이드록시프로필비스팔미타마이드엠이에이(5,000ppm)"],
  ["listed:ef30bf3596567d1f5c2109cf", 26, "라벤더추출물(0.01PPM)"],
  ["listed:4d52e336ab3fe623c98a9d4f", 33, "소듐디엔에이"],
])("%s exposes the exact reviewed formula under the same search ID", (id, count, ingredient) => {
  const product = getRoutineLookupProduct(id);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-13T05:10:00Z"));
  expect(formula).toMatchObject({ sourceUrl: product.listingUrl, volume: product.volume });
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients).toContain(ingredient);
  expect(readOfficialFormula(null, { ...product, volume: "10g" }, Date.parse("2026-12-13T05:10:00Z"))).toBeNull();
});

test.each([
  ["listed:9a1d2ecb10ae7988e31d4fb5", "toner", "30ml"],
  ["listed:f5aa351f826ab8c820a61002", "toner", "30ml"],
  ["listed:2d7143b1ba0071665b7be058", "toner", "30ml"],
  ["listed:b2edcaa1256d698ed2de1537", "toner", "10매"],
  ["listed:aa714dc991862bd390c864dc", "cleanser", "70g"],
  ["listed:69f8220d617d1eaaae991261", "serum", "30ml"],
  ["listed:d301540819347c5d5c01b115", "toner", "120ml"],
  ["listed:e662b9d3505c9f8feaf26c8f", "serum", "20ml"],
  ["listed:c8fdda9a9cfab34d6be7c953", "serum", "50ml"],
  ["listed:4dc2713a2e25652cf65732f2", "moisturizer", "50g"],
  ["listed:508e26b29db70b42406780b7", "serum", "2ml"],
  ["listed:2fb8110a7d98168e803597ee", "cleanser", "160ml"],
  ["listed:8b7e8e578738eaac3f5342e5", "cleanser", "200ml"],
  ["listed:24b8ad8eb05d84963ede4719", "cleanser", "150ml"],
  ["listed:f62774af9a9c25e4b97cf307", "cleanser", "150ml"],
  ["listed:ff0a20456ac872239a87512b", "serum", "16g"],
  ["listed:96eed3b55a31a67bba645dc3", "toner", "50ml"],
  ["listed:f492f5029a4c458f6c4fc263", "toner", "120ml"],
  ["listed:002812925f7f8f7d63340baf", "toner", "150ml"],
  ["listed:9f4a7d13772ff1f1849b367a", "cleanser", "150ml"],
  ["listed:43c11e756525920d34d7a3d4", "moisturizer", "50ml"],
  ["listed:05b42660e50eea108a2b61c7", "moisturizer", "50g"],
  ["listed:ef30bf3596567d1f5c2109cf", "cleanser", "120g"],
  ["listed:0787076504f7fb0b82f36d93", "serum", "30ml"],
  ["listed:4d52e336ab3fe623c98a9d4f", "serum", "50ml"],
  ["listed:279e4e9e61333c0ab741f6e3", "moisturizer", "70ml"],
  ["listed:9cb2446bfe2bd8c746918b6e","cleanser","150ml"],
  ["listed:c69f8d66a14df62e62b2188f","toner","150ml"],
  ["listed:ffff767d128ba05b9b8c45c3","toner","150ml"],
  ["listed:c0a87efbace0831b3efe5b35","moisturizer","150ml"],
  ["listed:6e2c436dd0f866431ac3ad33","moisturizer","75g"],
  ["listed:d170f9c93e95135109d70df9", "moisturizer", "200ml"],
  ["listed:42c3ecd18e299590047f2104", "moisturizer", "150ml"],
  ["listed:ac852b50752bf74dc56373a8", "toner", "200ml"],
  ["listed:6ef5789c5047bd7b1072828a", "toner", "170ml"],
  ["listed:cc81c5d1bb9a16d49a8d57a7", "toner", "160ml"],
  ["listed:250e0cfec0b4b79ebbff9266", "serum", "15ml"],
  ["listed:e1c227afa707817dff82cb86", "moisturizer", "100ml"],
  ["listed:96cefc47d9f5c76dcf8a5c8b", "moisturizer", "100ml"],
  ["listed:20d86545965a410dfb57f35f", "serum", "120ml"],
  ["listed:129d4ae0714e7f1afaec0ada", "serum", "30ml"],
  ["listed:13b5df3b6330160dcab887f5", "serum", "20ml / 50ml"],
  ["listed:c47ca2d3206422f9e8ec8235", "serum", "20ml / 50ml"],
  ["listed:fdacd3514fb1114b52d36951", "moisturizer", "100ml"],
  ["listed:b85ca7a938dbb562958a461b", "moisturizer", "100ml"],
  ["listed:0ffa0e841aa4f0dc7d4310b7", "cleanser", "100g"],
])("%s remains searchable and usable in the current routine without recommendation approval", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches[0]).toBe(product);
  expect(searchRoutineProducts(query, 12, false, [category === "toner" ? "serum" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
});

test("adding other package sizes preserves the existing Goodal and GASH product IDs", () => {
  const goodal = getRoutineLookupProduct("lookup:goodal:0000005767");
  const gash = getRoutineLookupProduct("listed:afd2cc542ab824428d2beaed");
  expect(goodal).toMatchObject({ brand: "구달", volume: "120ml" });
  expect(gash).toMatchObject({ brand: "가쉬", category: "toner" });
  expect(searchRoutineProducts(`${goodal.name} 120ml`, 12, false, ["toner"]).matches[0]).toBe(goodal);
  expect(searchRoutineProducts(gash.name, 12, false, ["toner"]).matches[0]).toBe(gash);
});
