import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("the domestic FULLY 90ml cream has a stable search and routine identity", () => {
  const product = getRoutineLookupProduct("listed:b3361f590a4a3facf0caa3c7");
  expect(product).toMatchObject({
    "id": "listed:b3361f590a4a3facf0caa3c7",
    "name": "풀리 율무 나이아신 푸딩 크림",
    "brand": "풀리",
    "brandAlias": "FULLY",
    "category": "moisturizer",
    "volume": "90ml",
    "sourceProductId": "1002098582",
    "listingUrl": "https://www.kurly.com/goods/1002098582",
    "listingOnly": true,
    "formulaVerified": false
  });
  expect(searchRoutineProducts(product.name, 30, false, ["moisturizer"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-29T14:40:44Z"));
  expect(formula).toMatchObject({ volume: "90ml", sourceUrl: "https://www.kurly.com/goods/1002098582" });
  expect(formula.ingredients).toHaveLength(48);
  expect(formula.ingredients).toEqual(expect.arrayContaining(["율무씨수(73%)", "나이아신아마이드(5%)"]));
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex"))
    .toBe("79215ffb23e040edcb0c54ad5ccc8fe6c36bfdb799dbbc09ca6a853242347e7c");
  expect(readOfficialFormula(null, { ...product, volume: "50ml" }, Date.parse("2026-12-29T14:40:44Z"))).toBeNull();
  expect(getRankedProductCandidates("cream", 4).map(candidate => candidate.id))
    .not.toContain(product.id);
});
