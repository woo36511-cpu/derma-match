import { readFile } from "node:fs/promises";

const hostname = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|kr|shop|net)$/i;
const textField = value => typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= 80;
const host = name => name.replace(/^www\./, "");

function catalogSource(value, key) {
  const url = new URL(value);
  const godo = url.pathname === "/goods/goods_list.php" && /^\?cateCd=\d{3,18}$/.test(url.search);
  const cafe = (/^\/category\/[^/]+\/\d+\/$/.test(url.pathname) || url.pathname === "/product/list.html") &&
    /^(?:\?cate_no=\d+)?$/.test(url.search);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash || !hostname.test(url.hostname) ||
      (!cafe && !godo)) throw new Error(`Invalid official catalog URL for ${key}`);
  return { url, type: godo ? "godo" : "cafe" };
}

export async function loadCatalogStores(existing, directoryPath = process.env.ROUTINE_BRAND_DIRECTORY) {
  const bundled = new URL("../data/official-brand-candidates.json", import.meta.url);
  const read = async path => JSON.parse(await readFile(path, "utf8"));
  const catalog = await read(new URL("../src/data/routineLookupExpansion.json", import.meta.url));
  const rows = await read(bundled);
  if (directoryPath) {
    const approved = await read(directoryPath);
    if (!Array.isArray(approved) || approved.length > 30) throw new Error("Expected up to 30 approved official brand candidates");
    rows.push(...approved);
  }
  rows.push(...Object.entries(catalog.brands ?? {}).flatMap(([key, brand]) =>
    brand.officialCatalogUrl ? [{
      key, brand: brand.name, alias: brand.alias, catalogUrl: brand.officialCatalogUrl,
      catalogUrls: brand.catalogUrls, listOnly: brand.listOnly,
    }] : []));

  const candidates = new Map();
  const normalize = name => name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const registeredNames = new Set(Object.values(existing).map(store => normalize(store.brand)));
  const registeredHosts = new Set(Object.values(existing).map(store => host(store.domain)));
  for (const row of rows) {
    if (!row || typeof row.key !== "string" || !/^[a-z][a-z0-9]{1,39}$/.test(row.key) ||
        !textField(row.brand) || !textField(row.alias)) throw new Error("Invalid official brand identity");
    const { url, type } = catalogSource(row.catalogUrl, row.key);
    if (Object.hasOwn(existing, row.key)) continue;
    const brand = normalize(row.brand);
    const domain = host(url.hostname);
    if (!brand || registeredNames.has(brand) || registeredHosts.has(domain) || candidates.has(row.key)) continue;
    const more = row.catalogUrls ?? [];
    if (!Array.isArray(more) || more.length > 12 || (row.listOnly && more.length))
      throw new Error(`Invalid additional catalog URLs for ${row.key}`);
    const extra = more.map(value => {
      const source = catalogSource(value, row.key);
      if (source.type !== type || host(source.url.hostname) !== domain)
        throw new Error(`Additional catalog URL outside the official store for ${row.key}`);
      return source.url;
    });
    registeredNames.add(brand);
    registeredHosts.add(domain);
    const paths = [["list", url.pathname + url.search], ...extra.map((url, index) =>
      [`category${index + 1}`, url.pathname + url.search])];
    if (row.key === "phymongshe" && domain === "phymongshe.co.kr") {
      // The all-products list omits some sizes from its first page.
      for (const [kind, category] of [["cleanse-tone", 260], ["serum", 181], ["cream", 336], ["sun", 339]]) {
        paths.push([kind, `/product/list.html?cate_no=${category}`]);
      }
    }
    if (row.key === "iope" && domain === "iope.com" && row.listOnly === true) {
      paths.push(["men", "/category/all/81/"]);
    }
    if (type === "cafe" && row.listOnly !== true) paths.push(["site", "/sitemap.xml"]);
    candidates.set(row.key, {
      brand: row.brand, alias: row.alias, domain: url.hostname, type, paths,
      listOnly: row.listOnly === true, catalogUrls: extra.map(url => url.href),
    });
  }
  return Object.fromEntries([...candidates, ...Object.entries(existing)]);
}
