import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  [
    "listed:c5599f6697a10da6feb2cba6",
    "에스테덤 인텐시브 레티놀+ 오일 세럼",
    "serum",
    "1520",
    "15ml",
    "https://naosmall.kr/product/detail.html?product_no=1520"
  ],
  [
    "listed:72098462c39ce7c0b5f8411e",
    "에스테덤 엑셀라쥬NT 밤-크림",
    "moisturizer",
    "1238",
    "50ml",
    "https://naosmall.kr/product/detail.html?product_no=1238"
  ],
  [
    "listed:72b4e2364c6263b0e5f28154",
    "에스테덤 엑셀라쥬NT 세럼",
    "serum",
    "1211",
    "30ml",
    "https://naosmall.kr/product/detail.html?product_no=1211"
  ]
])(
  "registers exact Korean Esthederm listing %s independently of formula review",
  (id,name,category,sourceProductId,volume,listingUrl) => {
    expect(id).toBe("listed:" + createHash("sha256").update(listingUrl).digest("hex").slice(0,24));
    const item=getRoutineLookupProduct(id);
    expect(item).toMatchObject({id,category,sourceProductId,volume,listingUrl,listingOnly:true,formulaVerified:false});
    const query=name+" "+volume;
    expect(exactRoutineLookupProducts(query,category)).toContain(item);
    expect(searchRoutineProducts(query,20,false,[category]).matches).toContain(item);
    expect(searchRoutineProducts(query,20,false,["cleanser"]).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(products.some(product=>product.id===id)).toBe(false);
    expect(getRankedProductCandidates(category,30).map(product=>product.id)).not.toContain(id);
  }
);
test("links only the reviewed ES 262 V4 15ml oil serum disclosure", () => {
  const product = getRoutineLookupProduct("listed:c5599f6697a10da6feb2cba6");
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({
    category: "serum",
    volume: "15ml",
    evidenceUrl: "https://naosmall.kr/product/detail.html?product_no=1520",
  });
  expect(formula.ingredients).toHaveLength(18);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex"))
    .toBe("42e8d87f7d166990fde11438ee14c4c007eebbb01be5b3bdc00c07ac81552aa9");
  expect(readOfficialFormula(null, { ...product, volume: "30ml" })).toBeNull();
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:72098462c39ce7c0b5f8411e"))).toBeNull();
  expect(readOfficialFormula(null, getRoutineLookupProduct("listed:72b4e2364c6263b0e5f28154"))).toBeNull();
});

test("preserves previous Esthederm and Cos De BAHA lookup identities",()=>{
  expect(getRoutineLookupProduct("listed:041164faea168777a10b9952")).toMatchObject({sourceProductId:"1402",category:"serum"});
  expect(getRoutineLookupProduct("listed:30e536fd267caff897aebd38")).toMatchObject({sourceProductId:"113",category:"cleanser"});
  expect(getRoutineLookupProduct("listed:2627b753cbdedb0f0bebd064")).toMatchObject({sourceProductId:"2139959657",category:"toner"});
});
