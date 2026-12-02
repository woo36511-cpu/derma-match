import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const listings = [
  ["listed:4c40a6c8e0128f763690e9fc", "나이팅게일 씨토닝 비타민 C 세럼", "", "serum", "nightingale.co.kr"],
  ["listed:9d392f081a6b9eb329d4e19f", "나이팅게일 데일리 더마 클렌징패드 마일드", "70매", "cleanser", "nightingale.co.kr"],
  ["listed:c5ff81b63bbbe33680ac52a8", "나이팅게일 엑토 히알루로닉 크림", "100ml", "moisturizer", "nightingale.co.kr"],
  ["listed:59e0655fe97aa029b2c14ac0", "나이팅게일 데일리 더마 클렌징패드 마일드 애씨드", "70매", "cleanser", "nightingale.co.kr"],
  ["listed:59647af0743b66b52e73befc", "나이팅게일 세파시카 앰플", "30ml", "serum", "nightingale.co.kr"],
  ["listed:ca37de38fd3c9b1375f7030a", "나이팅게일 세파시카 크림", "50ml", "moisturizer", "nightingale.co.kr"],
  ["listed:fa03c344c976b805f207087b", "나이팅게일 세파시카 토너", "200ml", "toner", "nightingale.co.kr"],
  ["listed:960e3d9e424aa0a605299b01", "나이팅게일 씨토닝 클리어 토너", "200ml", "toner", "nightingale.co.kr"],
  ["listed:9994572052b8f7541201e5c4", "나이팅게일 엑토 히알루로닉 토너", "200ml", "toner", "nightingale.co.kr"],
  ["listed:3e98295bc7c8e11145424053", "나이팅게일 엑토 히알루로닉 앰플", "50ml", "serum", "nightingale.co.kr"],
  ["listed:64ac0219c3bc84b82fbb7eb6", "낫츠 오캄 콜라겐 세럼", "50ml", "serum", "www.nots.co.kr"],
  ["listed:590d08fc2454f009122f8536", "낫츠 센텔라 트러블 케어 크림", "50g", "moisturizer", "www.nots.co.kr"],
  ["listed:d0b204d21befef1b89b68f80", "낫츠 28 레미디 밸런싱 토너 포맨", "100ml", "toner", "www.nots.co.kr"],
  ["listed:06e3f3ff32ea65d2124ffe68", "낫츠 28 레미디 밸런싱 토너", "100ml", "toner", "www.nots.co.kr"],
  ["listed:d74a54f36617e1dc41960103", "낫츠 28 레미디 리페어 크림", "30g", "moisturizer", "www.nots.co.kr"],
  ["listed:7392d7a6644859bf78871ff1", "낫츠 28 레미디 아크네 포어 폼클렌저", "120ml", "cleanser", "www.nots.co.kr"],
  ["listed:c6cfd5328a609f372c1f60fd", "낫츠 28 레미디 밸런싱 모이스춰라이저 포맨", "100ml", "moisturizer", "www.nots.co.kr"],
  ["listed:ef4d968fe2e79594706c6f62", "나인위시스 라이스 파우더 폴리쉬", "100ml", "cleanser", "9wishes.co.kr"],
];

test.each(listings)("the Korean storefront listing %s stays searchable and can be recorded", (id, name, volume, category, host) => {
  const product = getRoutineLookupProduct(id);
  const query = [name, volume].filter(Boolean).join(" ");
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).hostname).toBe(host);
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("the existing Nightingale and 9wishes search identities remain stable", () => {
  expect(getRoutineLookupProduct("listed:5a3910018c0fe0a1a2e16ab7")?.id).toBe("listed:5a3910018c0fe0a1a2e16ab7");
  expect(exactRoutineLookupProducts("나인위시스 라이스 포밍 클렌저 120ml", "cleanser").map(product => product.id)).toEqual(["lookup:ninewishes:98"]);
});
