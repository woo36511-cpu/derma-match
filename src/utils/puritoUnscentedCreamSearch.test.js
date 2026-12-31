import { createHash } from "crypto";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("searches and saves the exact domestic Purito unscented cream 50ml identity", () => {
  const id = "listed:c7fa8bd286012d5700efd9a4";
  const url = "https://chicor.com/goods/5100002008717";
  const name = "퓨리토 서울 원더 릴리프 센텔라 크림 언센티드";
  const product = getRoutineLookupProduct(id);
  expect(id).toBe("listed:" + createHash("sha256").update(url).digest("hex").slice(0, 24));
  expect(product).toMatchObject({ id, name, category: "moisturizer", volume: "50ml", listingUrl: url, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(name, "moisturizer")).toEqual([product]);
  expect(searchRoutineProducts("센텔라 언센티드 리커버리 크림", 30, false, ["moisturizer"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
