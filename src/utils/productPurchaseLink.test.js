import { getProductPurchaseLink, getVerifiedProductPurchaseLink } from "./productPurchaseLink";

test.each([
  { id: 2, link: "https://www.torriden.com/item" },
  { link: "https://www.coupang.com/vp/products/123?itemId=4" },
  { link: "https://link.coupang.com/a/example" },
  { marketplaceListing: {
    provider: "coupang", productName: "브랜드 예시 크림", volume: "50ml",
    verification: "search_index_identity_match", url: "https://www.coupang.com/vp/products/123",
  } },
])("uses an ordinary exact-name Coupang search for %o", evidence => {
  const result = getProductPurchaseLink({ name: "브랜드 예시 크림", volume: "50ml", ...evidence });
  const url = new URL(result.url);
  expect(url.origin + url.pathname).toBe("https://www.coupang.com/np/search");
  expect(url.searchParams.get("q")).toBe("브랜드 예시 크림 50ml");
  expect(result.affiliate).toBe(false);
});

test("uses official product page when the Coupang listing does not match the item", () => {
  const officialUrl = "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=123";
  expect(getProductPurchaseLink({
    name: "예시 크림", volume: "50ml", officialUrl,
    marketplaceListing: { provider: "coupang", verification: "search_index_identity_match",
      productName: "예시 크림", volume: "100ml", url: "https://www.coupang.com/vp/products/123" },
  })).toMatchObject({ url: officialUrl, label: "공식몰에서 보기" });
});

// eslint-disable-next-line no-script-url -- This fixture tests rejection of script URLs.
test.each(["javascript:alert(1)", "http://www.coupang.com/test", "https://user:password@www.coupang.com/test", "#", ""])(
  "rejects invalid purchase URL %s", link => {
    expect(getProductPurchaseLink({ name: "예시 크림", link }).url).toBe("");
  },
);


jest.mock("../data/productCoupangLinks.json", () => ({
  "2": "https://www.coupang.com/vp/products/42",
  "affiliate-test": "https://link.coupang.com/a/example",
}));

test("uses the affiliate link registered for the exact product ID", () => {
  expect(getProductPurchaseLink({
    id: "affiliate-test",
    name: "예시 크림",
    officialUrl: "https://shop.example.com/product",
  })).toEqual({
    url: "https://link.coupang.com/a/example",
    label: "쿠팡에서 보기",
    affiliate: true,
  });
});

test("uses the verified purchase page for the matching catalog ID", () => {
  const product = { id: "lookup:thepurelotus:1000000017" };
  const expected = {
    url: "https://www.thepurelotus.com/goods/goods_view.php?goodsNo=1000000017",
    label: "공식몰에서 구매",
    affiliate: false,
  };
  expect(getVerifiedProductPurchaseLink(product)).toEqual(expected);
  expect(getProductPurchaseLink(product)).toEqual(expected);
  expect(getVerifiedProductPurchaseLink({ id: "lookup:thepurelotus:1000000016", officialUrl: expected.url })).toBeNull();
});
