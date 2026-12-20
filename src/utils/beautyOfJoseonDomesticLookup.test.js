import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("finds Red Bean Water Gel as a moisturizer and restores the existing saved product ID", () => {
  const id = "listed:a8e66862519618cd58063d27";
  const name = "조선미녀 붉은 팥 수분 워터 젤 100ml";
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({
    id,
    name,
    category: "moisturizer",
    listingOnly: true,
    formulaVerified: false,
    listingUrl: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000188598"
  });
  expect(searchRoutineProducts(name, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(searchRoutineProducts(name, 20, false, ["toner"]).matches).not.toContain(product);
  expect(exactRoutineLookupProducts(name, "moisturizer")).toContain(product);
  expect(getCurrentRoutineProduct({ id, reaction: null })).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("moisturizer", 20).map((candidate) => candidate.id)).not.toContain(id);
});
