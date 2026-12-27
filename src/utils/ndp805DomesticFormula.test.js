import {createHash} from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import disclosures from "../../data/reviewed-retailer-formula-disclosures.json";
import {readOfficialFormula} from "../services/officialCosmetics";
import {getCurrentRoutineProduct, makeCurrentRoutineEntry} from "./currentRoutineReview";
import {getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts} from "./routineLookup";
import {getRankedProductCandidates} from "./routineRecommendation";
const listing={
  "id": "listed:1553f4eb0c934e0d872fbc44",
  "name": "NDP 엔디피 모링가 햄프 약산성 젤 클렌저",
  "brand": "NDP",
  "brandAlias": "엔디피",
  "category": "cleanser",
  "volume": "200ml",
  "sourceProductId": "805",
  "listingUrl": "https://ndpskin.com/product/%EC%A0%80%EC%9E%90%EA%B7%B9-%EC%A7%84%EC%A0%95-%EB%AA%A8%EB%A7%81%EA%B0%80-%ED%96%84%ED%94%84-%EC%95%BD%EC%82%B0%EC%84%B1-%EC%A0%A4-%ED%81%B4%EB%A0%8C%EC%A0%80/805/category/415/display/1/",
  "listingOnly": true,
  "formulaVerified": false
};
test("NDP SKU 805 domestic gel cleanser retains stable search identity and exact 20 ingredient disclosure",()=>{
 const product=getRoutineLookupProduct(listing.id);
 expect(product).toMatchObject(listing);
 expect(product.officialUrl).toBe(listing.listingUrl);
 expect(exactRoutineLookupProducts(listing.name,listing.category)).toContain(product);
 expect(searchRoutineProducts(listing.name,20,false,[listing.category]).matches).toContain(product);
 expect(searchRoutineProducts(listing.name,20,false,["serum"]).matches).not.toContain(product);
 expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
 const formula=formulas[listing.id];
 expect(sources[listing.id]).toMatchObject({sourceProductId:"805",volume:"200ml",sourceMarket:"KR",listingUrl:listing.listingUrl,officialUrl:listing.listingUrl});
 expect(formula.ingredients).toHaveLength(20);
 expect(formula.ingredients).toContain("드럼스틱잎추출물(200ppm)");
 expect(formula.ingredients).toContain("삼씨오일(5ppm)");
 expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("b351a227e4bccf32fd17e0f9b83debe67b36c68541b04569f18ed544cf2df02d");
 expect(disclosures[listing.id]).toMatchObject({officialUrl:listing.listingUrl,volume:"200ml",ingredientHash:"b351a227e4bccf32fd17e0f9b83debe67b36c68541b04569f18ed544cf2df02d"});
 expect(readOfficialFormula(null,product,Date.parse(formula.checkedAt))).toEqual(formula);
 expect(readOfficialFormula(null,{...product,volume:"50ml"},Date.parse(formula.checkedAt))).toBeNull();
 expect(getRankedProductCandidates("cleanser",50).map(x=>x.id)).not.toContain(product.id);
});
