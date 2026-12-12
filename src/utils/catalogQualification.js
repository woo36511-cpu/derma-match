import sameReviewedProductPage from './sameReviewedProductPage.js';
import comparison from './internalCompositionComparison.js';
import getAdultFacialScopeIssue from './getAdultFacialScopeIssue.js';

export function qualifyCatalogProducts(approvals, listings, formulas) {
  const byId = new Map(listings.products.map(product => [product.id, product]));
  const excluded = new Set((listings.discontinued ?? []).map(product => product.id));
  const internalComparison=comparison.buildInternalComparison({listings,formulas,scopeCheck:getAdultFacialScopeIssue});
  return approvals.flatMap(({ lookupId, ...profile }) => {
    const listing = byId.get(lookupId);
    const formula = formulas[lookupId];
    if (!listing || excluded.has(lookupId) || (listing.sourceMarket && listing.sourceMarket !== "KR") ||
        !formula || listing.name !== formula.name || listing.volume !== formula.volume ||
        listing.category !== formula.category || listing.officialUrl !== formula.sourceUrl ||
        profile.name !== listing.name || profile.brand !== listing.brand ||
        profile.category !== (listing.category === "moisturizer" ? "cream" : listing.category) ||
        profile.volume !== formula.volume || !sameReviewedProductPage(profile.link, formula.sourceUrl) ||
        (profile.category === "sunscreen" &&
          (!/^(?:[1-9]|[1-4]\d|50\+?)$/.test(profile.sunProtection?.spf ?? "") ||
           !/^\+{1,4}$/.test(profile.sunProtection?.pa ?? ""))) ||
        !Number.isFinite(Date.parse(formula.checkedAt)) ||
        JSON.stringify(profile.fullIngredients) !== JSON.stringify(formula.ingredients)) return [];
    return [{
      ...profile,
      legacyLookupIds: [lookupId],
      ...(profile.catalogAudit?.status==='reviewed'&&internalComparison.rows[lookupId]?{internalComposition:{version:internalComparison.version,grade:'C',lookupId,category:formula.category,sourceUrl:formula.sourceUrl,relative:internalComparison.rows[lookupId].relative,referenceFamilies:internalComparison.summary[formula.category].referenceFamilies,approvalEffect:'none'}}:{}),
      image: listing.image,
      evidence: {
        evidenceLevel: "formula_verified",
        officialProductVerified: true,
        domesticFormulaVerified: true,
        fullIngredientsVerified: true,
        priceVerified: false,
        lastVerifiedAt: formula.checkedAt.slice(0, 10),
        sources: [{ sourceType: "official_domestic_product_page", url: formula.sourceUrl }],
      },
    }];
  });
}
