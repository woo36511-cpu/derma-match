import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["lookup:hera:136", "헤라 옴므 에너지 리부팅 에센스 인 에멀젼"],
  ["lookup:hera:197", "헤라 옴므 블루 에센스 인 에멀전"],
])("retains the existing domestic HERA emulsion ID %s in the moisturizer filter", (id, name) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, category: "moisturizer", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(name, 20, false, ["moisturizer"]).matches).toContain(item);
  expect(searchRoutineProducts(name, 20, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct({ id, name, category: "serum", reaction: null })).toBe(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
  expect(getRankedProductCandidates("moisturizer", 30).map(candidate => candidate.id)).not.toContain(id);
});
