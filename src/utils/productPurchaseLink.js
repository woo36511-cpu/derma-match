import coupangLinks from "../data/productCoupangLinks.json";
import verifiedPurchaseLinks from "../data/verifiedProductPurchaseLinks.json";

export function isWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443");
  } catch {
    return false;
  }
}

export function isCoupangAffiliateUrl(value) {
  if (!isWebUrl(value)) return false;
  return ["link.coupang.com", "coupa.ng"].includes(new URL(value).hostname);
}

const isCoupang = value => isWebUrl(value) &&
  ["www.coupang.com", "coupang.com"].includes(new URL(value).hostname);

export function getVerifiedProductPurchaseLink(product) {
  const productLink = coupangLinks[product?.id];
  if (isCoupangAffiliateUrl(productLink)) {
    return { url: productLink, label: "쿠팡에서 보기", affiliate: true };
  }
  const verified = verifiedPurchaseLinks[product?.id];
  if (!isWebUrl(verified?.url) || isCoupangAffiliateUrl(verified.url)) return null;
  if (isCoupang(verified.url)) {
    return /^\/vp\/products\/\d+\/?$/.test(new URL(verified.url).pathname)
      ? { url: verified.url, label: "쿠팡에서 보기", affiliate: false } : null;
  }
  return { url: verified.url, label: verified.seller === "official" ? "공식몰에서 구매" : "판매처에서 구매", affiliate: false };
}

export function getProductPurchaseLink(product) {
  if (!product) return { url: "", label: "링크 준비중", affiliate: false };
  const verified = getVerifiedProductPurchaseLink(product);
  if (verified) return verified;
  const productLink = coupangLinks[product.id];
  const listing = product.marketplaceListing;
  const exactListing = listing?.provider === "coupang" && listing.productName === product.name &&
    listing.volume === product.volume && listing.verification === "search_index_identity_match";
  const coupangEvidence = [productLink, exactListing ? listing.url : null, product.link]
    .some(isCoupang) || isCoupangAffiliateUrl(product.link);
  if (coupangEvidence && product.name) {
    const name = product.name.trim();
    const volume = product.volume?.trim();
    const query = volume && !name.toLowerCase().includes(volume.toLowerCase()) ? `${name} ${volume}` : name;
    return { url: `https://www.coupang.com/np/search?q=${encodeURIComponent(query)}`,
      label: "쿠팡에서 검색", affiliate: false, note: "검색 결과에서 제품명과 용량을 확인해요." };
  }
  const official = [product.officialUrl, product.source, product.link]
    .find(url => isWebUrl(url) && !isCoupang(url) && !isCoupangAffiliateUrl(url));
  return official ? { url: official, label: "공식몰에서 보기", affiliate: false, note: product.purchaseSource?.note || "" }
    : { url: "", label: "링크 준비중", affiliate: false };
}
