import { getRecheckExperienceProducts } from "./recheckProductExperience";
import { getListedExperienceReference, getExperienceComparisonListings } from "./routineLookup";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:4a1746fcbf0c2a0dbbe98e18","moisturizer","50ml"],
  ["listed:bb7046999dd2be33b48dd625","serum","30ml"],
  ["listed:77dddeab43378220aab13146","moisturizer","110g"],
])("the domestic listing %s is searchable and available for routine recording", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.volume).toBe(volume ?? undefined);
  const query = volume ? product.name + " " + volume : product.name;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:863ae9932d5b132aad9506eb", "listed:030d7f9a480e20549dd7ff11", "listed:36d719f95cdb351bef13e294"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);

test.each(["listed:4a1746fcbf0c2a0dbbe98e18","listed:bb7046999dd2be33b48dd625","listed:77dddeab43378220aab13146"])(
  "listed SKU %s keeps its ID and can collect unverified experiences", id => {
    const p=getRoutineLookupProduct(id);
    const [response]=getRecheckExperienceProducts([makeCurrentRoutineEntry(p)],[],{[id]:{status:"consistent"}});
    expect(response).toMatchObject({id,volume:p.volume,catalogFormula:null,catalogFormulaCheckedAt:null});
    expect(response.experienceLookupId).toBeUndefined();
    const now=Date.parse("2026-12-05T12:00:00Z");
    const formula={name:p.name,category:p.category,volume:p.volume,sourceUrl:p.listingUrl,checkedAt:"2026-12-05",hydrationSignal:true,ingredients:["정제수","글리세린","판테놀","스쿠알란","잔탄검"]};
    expect(getListedExperienceReference(p,{[id]:formula},now)).toEqual({id,formula});
    expect(getListedExperienceReference(p,{[id]:{...formula,volume:"999ml"}},now)).toBeNull();
    const source={products:[]};
    expect(getExperienceComparisonListings(source,[],{},{[id]:formula},now).products.some(x=>x.id===id)).toBe(true);
    expect(getExperienceComparisonListings(source,[{lookupId:id}],{},{[id]:formula},now).products.some(x=>x.id===id)).toBe(false);
  }
);
