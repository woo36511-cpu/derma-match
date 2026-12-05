const {buildListedBridge}=require('./listedFormulaBridge.js');
const scopeCheck=require('./getAdultFacialScopeIssue.js');
// Read-only qualification view: legacy official rows are stored separately from expansion.
// Never infer a listing from a formula, or overwrite a colliding ID.
module.exports = function qualificationListings(base, expansion, retail = [], sources = {}) {
  if (base?.market !== 'KR' || expansion?.market !== 'KR' ||
      !Array.isArray(base.products) || !Array.isArray(expansion.products))
    throw Error('Expected both domestic official listing catalogs');
  const seen = new Set();
  for (const p of [...expansion.products, ...base.products]) {
    if (typeof p.id !== 'string' || !p.id || seen.has(p.id))
      throw Error('Duplicate or invalid official listing ID: ' + p.id);
    seen.add(p.id);
  }
  const legacy=[...expansion.products, ...base.products];
  const discontinued=[...(expansion.discontinued??[]), ...(base.discontinued??[])];
  const {ready}=buildListedBridge(retail,legacy,discontinued,sources,scopeCheck);
  return {...expansion, products:[...legacy,...ready], discontinued};
};
