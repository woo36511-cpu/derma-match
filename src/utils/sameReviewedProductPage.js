// Only the two unambiguous Cafe24 product-detail URL shapes are equivalent.
 // Never collapse host, product number, options, extra query parameters or fragments.
function productPageKey(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.hash) return null;
    const path = url.pathname.match(/^\/product\/[^/]+\/(\d+)\/?$/);
    if (path && !url.search) return url.origin + ':' + path[1];
    const entries = [...url.searchParams.entries()];
    if (url.pathname === '/product/detail.html' && entries.length === 1 &&
        entries[0][0] === 'product_no' && /^\d+$/.test(entries[0][1]))
      return url.origin + ':' + entries[0][1];
  } catch { /* invalid URL */ }
  return null;
}
function sameReviewedProductPage(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || !left || !right) return false;
  if (left === right) return true;
  const a = productPageKey(left), b = productPageKey(right);
  return a !== null && a === b;
}
module.exports = sameReviewedProductPage;
