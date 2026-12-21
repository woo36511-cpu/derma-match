import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const costokListings = [
  {
    "id": "listed:ebc2d7241802a4028a81957d",
    "name": "코스톡 비건 텐션 업 클렌징 폼",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "18",
    "listingUrl": "https://costok.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=18"
  },
  {
    "id": "listed:f32c3baaafda5470b9ead064",
    "name": "코스톡 톡톡 딥클렌징 폼",
    "category": "cleanser",
    "volume": "50ml",
    "sourceProductId": "12",
    "listingUrl": "https://costok.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=12"
  },
  {
    "id": "listed:2c9304e85ca641ffb7ea6cf4",
    "name": "코스톡 톡톡 딥클렌징 폼",
    "category": "cleanser",
    "volume": "250ml",
    "sourceProductId": "11",
    "listingUrl": "https://costok.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=11"
  },
  {
    "id": "listed:5f5365871c89e224ec7d7816",
    "name": "코스톡 타임리스 테카 드롭 크림",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "17",
    "listingUrl": "https://costok.co.kr/product/detail.html?cate_no=29&display_group=1&product_no=17"
  },
  {
    "id": "listed:a1e117248fc886cc76f16fe2",
    "name": "코스톡 타임리스 테카 드롭 앰플",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "15",
    "listingUrl": "https://costok.co.kr/product/detail.html?cate_no=29&display_group=1&product_no=15"
  }
];

test.each(costokListings)("finds the domestic COSTOK listing by its stable ID: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({ ...expected, brand: "코스톡", listingOnly: true, formulaVerified: false });
  expect(product.id).toBe("listed:" + createHash("sha256").update(expected.listingUrl).digest("hex").slice(0, 24));
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, expected.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [expected.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(expected.category, 20).map(candidate => candidate.id)).not.toContain(expected.id);
});

test.each(["listed:61101adb8d68713be21da52b", "listed:a41bb909f25282e8d1bdeca1"])(
  "preserves existing COSTOK routine lookup %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, brand: "코스톡" });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  }
);
