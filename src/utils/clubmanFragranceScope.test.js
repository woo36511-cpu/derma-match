import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("excludes the verified Clubman eau de toilette from toner search and keeps saved lookup", () => {
  const id = "listed:712fd3285cc831717ef3ac05";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name: "클럽맨피노드 드래곤 노어 오데토일렛 414ml" });
  expect(exactRoutineLookupProducts(product.name, "toner")).not.toContain(product);
  expect(searchRoutineProducts("드래곤 노어 오데토일렛", 20, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("toner", 20).map(candidate => candidate.id)).not.toContain(id);
});
