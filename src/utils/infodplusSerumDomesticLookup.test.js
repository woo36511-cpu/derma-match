import verifiedFormulas from "../data/verifiedRoutineFormulas.json";\nimport { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:ec8b7dcd48c6f522263a33f1","50","https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=50","https://ecimg.cafe24img.com/pg1016b35658482023/infodplus/web/product/big/20260313/887b29484238c11b241d158d7b65b68d.jpg"],
  ["listed:6c085552e831c174e28b5a10","51","https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=51","https://ecimg.cafe24img.com/pg1016b35658482023/infodplus/web/product/big/20260313/c685c863422906ce7af73cd61e0bf44e.jpg"],
])("keeps the standalone INFOD+ serum %s searchable without recommendation eligibility", (id, sourceProductId, listingUrl, image) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, listingUrl, image, category: "serum", volume: "30ml", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, "serum")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("serum", 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBe(verifiedFormulas[id]);
});
