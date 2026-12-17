import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  [
    "listed:5b3f845d822fc91b94e0ebdf",
    "제로이드 핌프로브 포밍 클렌저",
    "200ml",
    "329",
    "cleanser"
  ],
  [
    "listed:734d2ade28035d72072aabd7",
    "제로이드 핌프로브 모이스처라이저",
    "100ml",
    "326",
    "moisturizer"
  ],
  [
    "listed:b3971f62e571695dc8b64791",
    "제로이드 인텐시브 로션",
    "160ml",
    "319",
    "moisturizer"
  ],
  [
    "listed:54d9cc6dbeefc14e9287a491",
    "제로이드 수딩 로션",
    "160ml",
    "324",
    "moisturizer"
  ],
  [
    "listed:aeb74301695032684bd014e1",
    "제로이드 더마뉴얼 프로텍트 크림",
    "50ml",
    "331",
    "moisturizer"
  ],
  [
    "listed:7e085afef41f370b1e0d318e",
    "제로이드 더마뉴얼 리바이탈라이징 앰플",
    "30ml",
    "333",
    "serum"
  ],
  [
    "listed:80a9ff99a27cdd7f58bef143",
    "제로이드 수딩 젤 크림",
    "100ml",
    "367",
    "moisturizer"
  ]
];

test.each(products)("keeps ZEROID product %s searchable and outside recommendations", (id, name, volume, sourceProductId, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, volume, category, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("idx")).toBe(sourceProductId);
  expect(searchRoutineProducts(name, 20, false, [category]).matches).toContain(product);
  const otherCategory = category === "cleanser" ? "toner" : "cleanser";
  expect(searchRoutineProducts(name, 20, false, [otherCategory]).matches).not.toContain(product);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(category, 20).map((row) => row.id)).not.toContain(id);
});


test.each([
  ["listed:6e9fc6646c98673cce4f42b2", "제로이드 인텐시브 크림MD"],
  ["listed:6bc0f3c4621ed0d9cee1d472", "동국제약 마데카 MD 크림"]
])("keeps medical-device listing %s by ID while excluding it from cosmetic search", (id, query) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "moisturizer", listingOnly: true });
  expect(searchRoutineProducts(query, 20, false, ["moisturizer"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("moisturizer", 20).map((row) => row.id)).not.toContain(id);
});
