import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("connects the domestic Zeroid 240ml cleanser to its existing search and routine ID", () => {
  const id = "lookup:zeroid:325";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name: "제로이드 포밍 클렌저",
    category: "cleanser",
    volume: "240ml",
    listingUrl: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000209910",
  });
  expect(exactRoutineLookupProducts(product.name + " 240ml", "cleanser")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toEqual(publishedFormulas[id]);
  expect(formula.ingredients).toHaveLength(17);
  expect(formula.ingredients[6]).toBe("1,2-헥산다이올");
  expect(formula.sourceUrl).toBe("https://www.zeroid.co.kr/web/product/product_detail.asp?idx=325");
  expect(getRankedProductCandidates("cleanser", 30).map(candidate => candidate.id)).not.toContain(id);
});
