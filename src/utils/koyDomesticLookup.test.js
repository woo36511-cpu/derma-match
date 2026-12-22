import { createHash } from "crypto";
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listing = {
  id: "listed:b821c9bdac02d74a1d2f7bc6",
  name: "코이 솔리드 마이크로 파우더워시",
  category: "cleanser",
  volume: "35g",
  sourceProductId: "469",
  listingUrl: "https://koybeauty.kr/product/%EC%86%94%EB%A6%AC%EB%93%9C-%EB%A7%88%EC%9D%B4%ED%81%AC%EB%A1%9C-%ED%8C%8C%EC%9A%B0%EB%8D%94%EC%9B%8C%EC%8B%9C/469/category/43/display/1/"
};

test("finds the domestic KOY powder wash without changing its recommendation eligibility", () => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject({ ...listing, brand: "코이", listingOnly: true, formulaVerified: false });
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(product.name + " " + product.volume, "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["cleanser"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates("cleanser", 20).map(candidate => candidate.id)).not.toContain(product.id);
});

test.each(["lookup:koy:370", "lookup:koy:354", "lookup:koy:352", "lookup:koy:380"])(
  "preserves existing KOY routine lookup %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, brand: "코이" });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  }
);
