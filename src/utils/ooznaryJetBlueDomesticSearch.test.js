import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import disclosures from "../../data/reviewed-retailer-formula-disclosures.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listing = {
  "id": "listed:3fd81a1b00153c952c2cbcdc",
  "name": "오우즈너리 젯 블루 토너 300ml",
  "brand": "오우즈너리",
  "brandAlias": "Ooznary",
  "category": "toner",
  "volume": "300ml",
  "sourceProductId": "1000000000",
  "listingUrl": "https://m.ooznary.com/goods/goods_view.php?goodsNo=1000000000",
  "listingOnly": true,
  "formulaVerified": false
};

test("official Ooznary Jet Blue 300ml toner remains searchable with its exact verified formula and no recommendation approval", () => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = formulas[listing.id];
  expect(sources[listing.id]).toMatchObject({sourceProductId:listing.sourceProductId, volume:listing.volume, sourceMarket:"KR", listingUrl:listing.listingUrl, officialUrl:listing.listingUrl});
  expect(product.officialUrl).toBe(listing.listingUrl);
  expect(formula.ingredients).toHaveLength(41);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("e23f6acb9eddf83918813249c20d259eb268d60a5484ff44162769c1bd2f89ce");
  expect(disclosures[listing.id]).toMatchObject({officialUrl:listing.listingUrl, volume:listing.volume, ingredientHash:"e23f6acb9eddf83918813249c20d259eb268d60a5484ff44162769c1bd2f89ce"});
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, {...product, volume:"200ml"}, Date.parse(formula.checkedAt))).toBeNull();
  expect(readOfficialFormula(null, {...product, officialUrl:"https://www.ooznary.com/goods/goods_view.php?goodsNo=1000000083"}, Date.parse(formula.checkedAt))).toBeNull();
  expect(getRankedProductCandidates("toner", 50).map(candidate => candidate.id)).not.toContain(product.id);
  expect(getRoutineLookupProduct("listed:4c1cc2f82322d29d9699f176")).toMatchObject({ category: "toner", volume: "200ml" });
  expect(getRoutineLookupProduct("listed:277055770f4ebd2905f88e53")).toMatchObject({ category: "serum" });
});
