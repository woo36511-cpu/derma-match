// Read-only qualification view: legacy official rows are stored separately from expansion.
// Never infer a listing from a formula, or overwrite a colliding ID.
module.exports = function qualificationListings(base, expansion) {
  if (base?.market !== 'KR' || expansion?.market !== 'KR' ||
      !Array.isArray(base.products) || !Array.isArray(expansion.products))
    throw Error('Expected both domestic official listing catalogs');
  const seen = new Set();
  for (const p of [...expansion.products, ...base.products]) {
    if (typeof p.id !== 'string' || !p.id || seen.has(p.id))
      throw Error('Duplicate or invalid official listing ID: ' + p.id);
    seen.add(p.id);
  }
  return {...expansion, products:[...expansion.products, ...base.products],
    discontinued:[...(expansion.discontinued??[]), ...(base.discontinued??[])]};
};
