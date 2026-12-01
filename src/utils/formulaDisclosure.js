const labels = {
  official_domestic_package_label: "국내 제품 포장 전성분",
  official_domestic_retailer_disclosure: "국내 판매처 전성분 고시",
};

export function getVerifiedFormulaDisclosure(formula, lookupId) {
  const disclosure = formula?.disclosure;
  if (!disclosure || !Object.hasOwn(labels, disclosure.sourceType) ||
      disclosure.market !== "KR" || typeof lookupId !== "string" || disclosure.lookupId !== lookupId || typeof disclosure.url !== "string" ||
      ![disclosure.issuer, disclosure.versionMatch].every(value => typeof value === "string" && value.trim())) return null;
  try {
    const url = new URL(disclosure.url);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        /(?:^|\.)(?:hwahae\.(?:co\.kr|com)|glowpick\.com)$/i.test(url.hostname)) return null;
    return disclosure;
  } catch { return null; }
}

export function getFormulaDisclosureLabel(formula) {
  const type = formula?.disclosure?.sourceType;
  return Object.hasOwn(labels, type) ? labels[type] : "브랜드 공식 제품 정보";
}
