import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("the domestic 490ml oil is searchable and keeps the 200ml listing distinct", () => {
  const product = getRoutineLookupProduct("listed:0c236a4efe6a71f206af95ab");
  expect(product).toMatchObject({
    name: "포인트앤 딥 클린 포어 클렌징 오일 490ml",
    brand: "포인트앤",
    category: "cleanser",
    volume: "490ml",
    sourceProductId: "4114934",
    listingUrl: "https://www.musinsa.com/products/4114934",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(getRoutineLookupProduct("listed:cdb3b918d3bf107ca5cc11a1")).toMatchObject({
    brand: "포인트앤",
    listingUrl: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000207746",
  });
  expect(searchRoutineProducts(product.name, 30, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const now = Date.parse("2026-12-29T12:00:00Z");
  const formula = readOfficialFormula(null, product, now);
  expect(formula).toMatchObject({
    name: product.name,
    category: "cleanser",
    volume: "490ml",
    sourceUrl: "https://lottemartzetta.com/products/OS8801046418796/details",
    evidenceUrl: "https://lottemartzetta.com/products/OS8801046418796/details",
    checkedAt: "2026-12-29T11:50:26Z",
    hydrationSignal: false,
  });
  expect(formula.ingredients).toHaveLength(24);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex"))
    .toBe("234a64441449a8e59bc57b9b148342ad4b64ab88e0a3efcbd74068091830a0ef");
  expect(readOfficialFormula(null, { ...product, volume: "200ml" }, now)).toBeNull();
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:cdb3b918d3bf107ca5cc11a1"), now)).toBeNull();
});
