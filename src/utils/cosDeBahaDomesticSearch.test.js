import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("registers the Korean Cos De BAHA GS toner as a search-only listing", () => {
  const id = "listed:2627b753cbdedb0f0bebd064";
  const query = "코스드바하 GS 페이셜 토너 200ml";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    sourceProductId: "2139959657",
    category: "toner",
    volume: "200ml",
    listingOnly: true,
    formulaVerified: false
  });
  expect(exactRoutineLookupProducts(query, "toner")).toContain(item);
  expect(searchRoutineProducts(query, 20, false, ["toner"]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toMatchObject({ volume: "200ml", sourceUrl: "https://cosdebaha.co.kr/products/gs-toner-200/" });
  expect(products.some(product => product.id === id)).toBe(false);
  expect(getRankedProductCandidates("toner", 30).map(product => product.id)).not.toContain(id);
  expect(getRoutineLookupProduct("listed:e259180a9fd9d25fe3bffe27")).toMatchObject({ category: "serum" });
});
