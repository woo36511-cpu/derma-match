import { readFile, writeFile } from 'node:fs/promises';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const write = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n');
const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

async function readHandoff(queue) {
  try {
    return (await read(`${queue}-handoff.json`)).candidates;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function isPublicHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

async function prepareBrands() {
  // Only the brand crawl requires the external parser dependencies. The
  // experience/registration paths are local JSON transformations.
  const [{ loadCatalogStores }, { stores }] = await Promise.all([
    import('./official-brand-directory.mjs'), import('./sync-official-routine-catalog.mjs'),
  ]);
  const [requests, domestic, imports] = await Promise.all(
    ['requests', 'domestic', 'imports'].map(readHandoff),
  );
  const byAge = (a, b) => String(a.checkedAt ?? '').localeCompare(String(b.checkedAt ?? ''));
  const handoffs = [...requests.sort(byAge), ...[...domestic, ...imports].sort(byAge)];
  const registered = await loadCatalogStores(stores);
  const registeredNames = new Set(Object.values(registered).flatMap(store => [store.brand, store.alias].map(normalize)));
  const selected = [];
  const skipped = [];
  for (const { candidate, products, marketEvidenceUrl, accessEvidenceUrl } of handoffs) {
    if (!candidate) continue;
    const { key, brand, alias, catalogUrl, catalogUrls, listOnly } = candidate;
    const samples = new Set((products ?? []).filter(product => product.name && isPublicHttps(product.url))
      .map(product => new URL(product.url).href));
    if (samples.size < 2 || !isPublicHttps(marketEvidenceUrl) || !isPublicHttps(accessEvidenceUrl)) {
      skipped.push({ key, reason: 'missing_handoff_evidence' });
      continue;
    }
    const names = [brand, alias].map(normalize);
    if (Object.hasOwn(registered, key) || names.some(name => registeredNames.has(name)) ||
        selected.some(row => row.key === key)) continue;
    const row = { key, brand, alias, catalogUrl, catalogUrls, listOnly };
    await write('brand-candidate-check.json', [...selected, row]);
    try {
      const trial = await loadCatalogStores(stores, 'brand-candidate-check.json');
      if (!Object.hasOwn(trial, key)) {
        skipped.push({ key, reason: 'duplicate_or_shared_store' });
        continue;
      }
      selected.push(row);
      names.filter(Boolean).forEach(name => registeredNames.add(name));
    } catch (error) {
      skipped.push({ key, reason: error.message });
    }
    if (selected.length === 30) break;
  }
  await write('brand-candidate-report.json', { selected: selected.map(row => row.key), skipped });
  await write('brand-candidates.json', selected);
}

async function prepareRegistration() {
  const candidates = await read('brand-candidates.json');
  const catalog = candidates.length ? await read('brand-catalog-check.json') : { coverage: {}, products: [] };
  const verified = new Set();
  const checked = candidates.map(candidate => {
    const coverage = catalog.coverage[candidate.key];
    const count = catalog.products.filter(product => product.brand === candidate.brand).length;
    if (coverage?.usefulPages > 0 && count >= 2) verified.add(candidate.key);
    return { key: candidate.key, count, coverage: coverage ?? null };
  });
  await write('brand-registration-ready.json', {
    candidates: candidates.filter(candidate => verified.has(candidate.key)).slice(0, 5),
    checked,
  });
}

async function prepareExperience() {
  const [catalog, formulas, handoff] = await Promise.all([
    read('src/data/routineLookupExpansion.json'),
    read('src/data/verifiedRoutineFormulas.json'),
    read('experience-handoff.json'),
  ]);
  const history = new Map();
  for (const record of handoff.records) {
    const key = JSON.stringify([record.lookupId, normalize(record.volume)]);
    const previous = history.get(key);
    if (!previous || String(previous.checkedAt) < String(record.checkedAt)) history.set(key, record);
  }
  const rows = catalog.products.flatMap(product => {
    const formula = formulas[product.id];
    if (!formula || formula.name !== product.name || normalize(formula.volume) !== normalize(product.volume) ||
        formula.sourceUrl !== product.officialUrl || !formula.ingredients?.length) return [];
    const prior = history.get(JSON.stringify([product.id, normalize(product.volume)]));
    return [{ lookupId: product.id, name: product.name, volume: product.volume, officialUrl: product.officialUrl,
      formulaCheckedAt: formula.checkedAt, priorCheckedAt: prior?.checkedAt ?? null,
      priorStatus: prior?.status ?? null, status: prior ? 'prior_evidence_requires_version_check' : 'review_source_needed' }];
  });
  rows.sort((a, b) => (a.priorCheckedAt ?? '').localeCompare(b.priorCheckedAt ?? '') || a.lookupId.localeCompare(b.lookupId));
  await write('experience-batch.json', { catalogCount: catalog.products.length, identityReadyCount: rows.length, rows });
  console.log(`Prepared ${rows.length} of ${catalog.products.length} product identities for authorized review-source checks.`);
}

const mode = process.argv[2];
if (mode === 'brands') await prepareBrands();
else if (mode === 'registration') await prepareRegistration();
else if (mode === 'experience') await prepareExperience();
else throw new Error('Expected brands, registration or experience');
