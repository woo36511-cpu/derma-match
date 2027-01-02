import formulas from "../data/verifiedRoutineFormulas.json";
import disclosures from "../../data/reviewed-retailer-formula-disclosures.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";
import { createHash } from "crypto";

const rows = [
  {
    "id": "lookup:cellinshot:266",
    "ingredientHash": "7e653b43bf1cb6b90a84f73b1660c2f964b4e91bad7aa032d09d38c108fb8b68",
    "formulaHash": "8da737841e0655d619f6351105fdd35658acdc9aaaadacb59a2d6785c7f8c2aa",
    "count": 53,
    "category": "moisturizer",
    "volume": "20ml"
  },
  {
    "id": "lookup:cellinshot:21",
    "ingredientHash": "58a97a7ebb8a983cd50422bd0d9de8d90f86e27e8c54e7d50d6719ef52b2b9cf",
    "formulaHash": "3be922ee4b6c930057952b4e56cd7ebe1df606f28d9d2e8a5ce18c4c873380f7",
    "count": 52,
    "category": "serum",
    "volume": "50ml"
  },
  {
    "id": "lookup:cellinshot:23",
    "ingredientHash": "91507e8dfe51ced115aebee75df94a7682f5281f2af649402d3adc7d3f594e7c",
    "formulaHash": "7a9e91d3618518dc93a8b7ed3a7da94c94b608ff5a4dd847f35ab03bf3602e64",
    "count": 52,
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "lookup:cellinshot:111",
    "ingredientHash": "2942f70d4bb4122daabb75ab908802e99347b1160987d68e3e1c2dce32d9f69a",
    "formulaHash": "3751aa15b6fa331882b84ab3788f202e0b233b6caa230f8818ff0229432a2ca3",
    "count": 53,
    "category": "serum",
    "volume": "30ml"
  }
];

test.each(rows)("connects the complete domestic CELLINSHOT formula for $id", ({id,volume,category,count,ingredientHash,formulaHash}) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,volume,category});
  const formula = formulas[id];
  expect(formula).toMatchObject({name:product.name,category,volume,sourceUrl:product.officialUrl});
  expect(formula.ingredients).toHaveLength(count);
  const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  expect(hash(formula.ingredients)).toBe(ingredientHash);
  expect(hash([formula.name,formula.category,formula.volume,formula.sourceUrl,formula.ingredients])).toBe(formulaHash);
  expect(disclosures[id]).toMatchObject({ingredientHash,volume,officialUrl:product.officialUrl,evidenceUrl:product.officialUrl});
  expect(readOfficialFormula(null,product,Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null,{...product,volume:"999ml"})).toBeNull();
  expect(exactRoutineLookupProducts(product.name,category)).toContain(product);
  expect(searchRoutineProducts(product.name,30,false,[category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category,50).map(x=>x.id)).not.toContain(id);
});

test("does not collapse the 100 and 700 serums with different disclosed amounts and order", () => {
  expect(formulas["lookup:cellinshot:21"].ingredients.at(-1)).toContain("(1.2ppb)");
  expect(formulas["lookup:cellinshot:23"].ingredients.at(-2)).toContain("(7.2ppb)");
  expect(formulas["lookup:cellinshot:266"].ingredients).toContain("판테놀(1,000ppm)");
  expect(formulas["lookup:cellinshot:111"].ingredients).toContain("인체줄기세포배양액(2,000ppm)");
});
