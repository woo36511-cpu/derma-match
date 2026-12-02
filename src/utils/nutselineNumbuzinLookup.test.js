import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const rows = [
  ["listed:2d3f31e996f95a413c5f699f", "넛세린 슈퍼넛 허니 밤 듀얼 크림", "60ml", "moisturizer", "nutseline.com"],
  ["listed:95200af737bf8b11e747b69a", "넛세린 소이넛 버블 앰플", "90ml", "serum", "nutseline.com"],
  ["listed:4060eebf7fb1f5ecb848f911", "넛세린 펩타이드 4D 페이스 괄사 세럼", "35ml", "serum", "nutseline.com"],
  ["listed:575c5bd85906b5494230cf3b", "넛세린 시카넛 카밍 크림", "60ml", "moisturizer", "nutseline.com"],
  ["listed:86ee9e422d1944d1e637ad3c", "넛세린 소이넛 프로틴 밀크 토너", "300ml", "toner", "nutseline.com"],
  ["listed:0e150753b2da48f238d261eb", "넛세린 소이넛 두부 푸딩 크림", "50ml", "moisturizer", "nutseline.com"],
  ["listed:f1517ca0c17f864fe8e38526", "넛세린 시카넛 히알 앰플", "90ml", "serum", "nutseline.com"],
  ["listed:8031512c97561c94035377a9", "넛세린 시카넛 카밍 크림", "25ml", "moisturizer", "nutseline.com"],
  ["listed:d08cfa50c10137d281473f76", "넛세린 시어넛 배리어 크림", "60ml", "moisturizer", "nutseline.com"],
  ["listed:4d45c07f1146aea4ef67a5e7", "넘버즈인 6번 푹잠 마스크팩 세럼", "50ml", "serum", "numbuzin.com"],
];

test.each(rows)("domestic listing %s stays searchable without changing recommendation eligibility", (id, name, volume, category, host) => {
  const entry = getRoutineLookupProduct(id);
  const query = `${name} ${volume}`;
  expect(entry).toMatchObject({ id, category, volume, formulaVerified: false, listingOnly: true });
  expect(new URL(entry.listingUrl).hostname).toBe(host);
  expect(exactRoutineLookupProducts(query, category)).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test("the older face serum name resolves to the same entry and existing brand IDs still resolve", () => {
  const current = rows.find(([, name]) => name.includes("펩타이드 4D"))[0];
  expect(exactRoutineLookupProducts("넛세린 소이넛 프로틴 페이스 괄사 세럼 35ml", "serum").map(x => x.id)).toEqual([current]);
  expect(getRoutineLookupProduct("listed:fc3d28ffa25bbd5a7ef13c12")?.id).toBe("listed:fc3d28ffa25bbd5a7ef13c12");
  expect(getRoutineLookupProduct("lookup:numbuzin:131")?.id).toBe("lookup:numbuzin:131");
  expect(getRoutineLookupProduct("lookup:nacific:2224")?.id).toBe("lookup:nacific:2224");
});
