import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import disclosures from "../../data/reviewed-retailer-formula-disclosures.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:2b8ef98356c466e6ceb17f70",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "116",
    "count": 40,
    "ingredientHash": "564d9430a124ebfb73f90a9deb65875a1d710e8c7f6083eac1a77cc28cb6efc8",
    "evidenceUrl": "https://www.hyggee.com/detail/kr_cleansing/phgel200_p00000em/007.jpg"
  },
  {
    "id": "listed:b1ed8b894602d6dee328ad1e",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "175",
    "count": 41,
    "ingredientHash": "4ef398a9602d8371e0f9f90853657574a177fc2433b81b463a90b231e50e5790",
    "evidenceUrl": "https://www.hyggee.com/detail/kr_chamoline/toner_p00000gt/007_.jpg"
  }
];
test.each(rows)("links exact domestic HYGGEE disclosure $sourceProductId", ({ id, category, volume, sourceProductId, count, ingredientHash, evidenceUrl }) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  const at = Date.parse(formula.checkedAt);
  expect(product).toMatchObject({ id, category, sourceProductId, volume, listingOnly: true });
  expect(sources[id]).toMatchObject({ volume, sourceProductId, listingUrl: product.listingUrl, officialUrl: product.officialUrl, sourceMarket: "KR" });
  expect(disclosures[id]).toMatchObject({ volume, evidenceUrl, ingredientHash });
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(ingredientHash);
  expect(readOfficialFormula(null, product, at)).toEqual(formula);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, at)).toBeNull();
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 50).map(candidate => candidate.id)).not.toContain(id);
});
