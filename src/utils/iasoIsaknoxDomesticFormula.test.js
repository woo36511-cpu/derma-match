import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  const serialized = JSON.stringify(ingredients);
  let hash = 2166136261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test.each([
  ["listed:96a74609f927382bc12610fc", "이아소", "130ml", "2558230", 34, 3404222339, "https://www.iaso.co.kr/shop/shopdetail.html?GfDT=aWt3Ul0%3D&branduid=2558230&current_category=005&mcode=001&scode=&search=&sort=manual&type=Y&xcode=005"],
  ["listed:53ee1b28a1d0d8c0d9adc864", "이아소", "150g", "44", 52, 930948718, "https://www.iaso.co.kr/shop/shopdetail.html?GfDT=bmt%2FW1w%3D&branduid=44&mcode=001&scode=&search=&special=5&xcode=002"],
  ["listed:f70e1e15d20ef1f46ee85d13", "이자녹스", "130ml", "ACM60873", 43, 1425180753, "https://item.gmarket.co.kr/Item?goodsCode=3340916178"],
])("connects the exact domestic cleanser formula for %s", (id, brand, volume, sourceProductId, count, hash, sourceUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand, category: "cleanser", volume, sourceProductId, listingOnly: true });
  expect(exactRoutineLookupProducts(product.name, "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cleanser", 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: product.name, category: "cleanser", volume, sourceUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(ingredientHash(formula.ingredients)).toBe(hash);
  expect(readOfficialFormula(null, { ...product, volume: "1ml" })).toBeNull();
});
