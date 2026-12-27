import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import disclosures from "../../data/reviewed-retailer-formula-disclosures.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  {
    "id": "listed:a79a87365daa0b00224d2918",
    "category": "moisturizer",
    "volume": "120ml",
    "sourceProductId": "131",
    "size": 69,
    "ingredientHash": "adfa3e3d726b5115b926d10175f3fbe6abe5c82c2ec25d94637f6051ad77ef0f",
    "evidenceUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=60460&onlineProdCode=111070001745"
  },
  {
    "id": "listed:20d12516df78839f8f33169e",
    "category": "serum",
    "volume": "40ml",
    "sourceProductId": "132",
    "size": 61,
    "ingredientHash": "8413f9104917796dca8333937260b1f9ed00dbf0fe8c576fc58275a0eced7429",
    "evidenceUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=60461&onlineProdCode=111070001746"
  },
  {
    "id": "listed:8166c0cc191d7ff279ae7115",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "134",
    "size": 72,
    "ingredientHash": "dfcf34ee545ebd4bf78c2ccc0a8279843d1f11208ccff059147f748d5678ca66",
    "evidenceUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=60462"
  },
  {
    "id": "listed:b54abf6f7ecfdfd09b286ec9",
    "category": "moisturizer",
    "volume": "140ml",
    "sourceProductId": "162",
    "size": 60,
    "ingredientHash": "9be38d10e9fff1421ef8c4cc04ce6f27b9727a496f8f75e193bba05a8f115643",
    "evidenceUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=57584&onlineProdCode=111070001657"
  },
  {
    "id": "listed:3f7a25dee6cc78f81237d85c",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "3519528",
    "size": 35,
    "ingredientHash": "09a77afefad3ff1fa6496d1ff5267fb0c31646c40c875ae1f264d95ef4ace28b",
    "evidenceUrl": "https://gi.esmplus.com/wokaixin/usungcho/cleansingfoam2.jpg"
  }
];

test.each(reviewed)("links the complete domestic disclosure for $sourceProductId", ({ id, category, volume, sourceProductId, size, ingredientHash, evidenceUrl }) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  const at = Date.parse(formula.checkedAt);

  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true });
  expect(sources[id]).toMatchObject({ volume, sourceProductId, listingUrl: product.listingUrl, officialUrl: product.officialUrl, sourceMarket: "KR" });
  expect(disclosures[id]).toMatchObject({ volume, evidenceUrl, ingredientHash });
  expect(formula.ingredients).toHaveLength(size);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(ingredientHash);
  expect(readOfficialFormula(null, product, at)).toEqual(formula);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, at)).toBeNull();
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 50).map(candidate => candidate.id)).not.toContain(id);
});
