import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";

const reviewed = [
  {
    "id": "listed:d535a0e52a853fdd4622c8fe",
    "volume": "300ml",
    "sourceUrl": "https://www.toun28.com/renew/product/1499",
    "count": 28,
    "first": "정제수",
    "last": "하이드록시아세토페논"
  },
  {
    "id": "listed:f468f4efc2fa24627c330286",
    "volume": "300ml",
    "sourceUrl": "https://www.toun28.com/renew/product/1565",
    "count": 40,
    "first": "병풀잎수(83%)",
    "last": "말라카이트추출물"
  },
  {
    "id": "listed:036844a126de0025d97b2625",
    "volume": "30ml",
    "sourceUrl": "https://www.toun28.com/renew/product/1568",
    "count": 11,
    "first": "정제수",
    "last": "에틸헥실글리세린"
  }
];

test.each(reviewed)("connects the domestic declaration for $id", ({ id, volume, sourceUrl, count, first, last }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, volume, listingUrl: sourceUrl });
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[0]).toBe(first);
  expect(formula.ingredients.at(-1)).toBe(last);
});
