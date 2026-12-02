import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const domesticListings = [
  ["listed:f6b276729eb139f9188546fd", "김정문알로에 릴리프 크림 익스트림", "50g", "moisturizer", "www.cureofficial.com"],
  ["listed:0df2b3a474b8b8bc38a31865", "김정문알로에 리알로에 젤리 크림", "100ml", "moisturizer", "www.cureofficial.com"],
  ["listed:f9e88170d52b1bd4dad75417", "김정문알로에 배리어 릴리프 크림", "100ml", "moisturizer", "www.cureofficial.com"],
  ["listed:6bc49fd762a94972b01bfeef", "김정문알로에 큐어크림 플러스", "80g", "moisturizer", "www.cureofficial.com"],
  ["listed:3757e8543c0879a531fa86d2", "김정문알로에 피토 그린 세럼 에스", "50ml", "serum", "www.cureofficial.com"],
  ["listed:c144e780209095d5fd9bf8d8", "김정문알로에 알로에 콜라겐 세럼", "30g", "serum", "www.cureofficial.com"],
  ["listed:64ac818ccf27123fcc59e56f", "나노레시피 카밍 부스터 토너", "100ml", "toner", "nanorecipe.com"],
  ["listed:7b24d948aeda1299955b3120", "나노레시피 카밍 부스터 로션", "100ml", "moisturizer", "nanorecipe.com"],
];

test.each(domesticListings)("the domestic search listing %s keeps its source and routine identity", (id, name, volume, category, host) => {
  const product = getRoutineLookupProduct(id);
  const query = `${name} ${volume}`;
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).hostname).toBe(host);
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("new domestic listings preserve existing Cure and NARINFLA lookup IDs", () => {
  expect(exactRoutineLookupProducts("김정문알로에 피토 그린 토너 에스 130ml", "toner").map(product => product.id)).toContain("lookup:curealoe:224");
  expect(exactRoutineLookupProducts("나린플라 리페어 톤업 앰플", "serum").map(product => product.id)).toEqual(["lookup:narinfla:72"]);
  expect(getRoutineLookupProduct("listed:dd707c9d321f08b8222fa606")?.id).toBe("listed:dd707c9d321f08b8222fa606");
});
