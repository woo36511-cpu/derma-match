import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";

test("connects the domestic TOUN28 50g cream to its existing lookup", () => {
  const id = "listed:2b2df789210f0bd5c2bc3c6c";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, volume: "50g", listingUrl: "https://www.toun28.com/renew/product/1271" });
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(publishedFormulas[id]);
  expect(formula.ingredients).toHaveLength(51);
  expect(formula.ingredients[0]).toBe("병풀잎수(53.8%)");
  expect(formula.ingredients.at(-1)).toBe("글리세린");
});
