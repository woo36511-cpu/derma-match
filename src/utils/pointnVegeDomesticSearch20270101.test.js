import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";

test("exact Korean Point& Vege 150g cleanser is searchable but not formula verified or approved", () => {
  const url = "https://item.gmarket.co.kr/Item?goodsCode=4389088588";
  const id = "listed:" + createHash("sha256").update(url).digest("hex").slice(0,24);
  expect(id).toBe("listed:d18292fde099fdec446f1907");
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id, name:"포인트앤 수분 촉 베지 클렌징 폼", brand:"포인트앤", volume:"150g", category:"cleanser", listingUrl:url, listingOnly:true, formulaVerified:false});
  expect(exactRoutineLookupProducts(product.name + " 150g", "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1,5,10]) expect(getRankedProductCandidates("cleanser",level).some(candidate => candidate.id === id)).toBe(false);
});
