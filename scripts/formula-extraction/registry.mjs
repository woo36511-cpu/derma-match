import { readFileSync } from "node:fs";
import { normalizeOfficialOfferVolume } from "../watch-roundlab-catalog.mjs";

// Only evidence can be supplied by rows. No JS, selectors, fallback flags or approval fields.
const schema = {
  phymongsheOffer: "sku name legal offer volume category url seller",
  wellageOffer: "sku name legal offer volume category url seller",
  kopher: "sku name legal volume category url sizes",
  natureRepublic: "sku name legal volume category allowNew",
  purito: "sku category volume listingUrl name path search declaredVolume manufacturer",
  tirtir: "sku name sales volume category url manufacturer",
  toun28: "sku name volume category declaredName declaredVolume body",
  ultraV: "sku name title category volume maker parts",
  duplicate: "sku category volume brand url names sizes",
  irecipe: "sku category volume legal offer url",
  iope: "sku category volume code",
  anua: "category volume url spelling",
  numbuzin: "category volume url expected",
  papaRecipe: "sku volume",
  blancNature: "sku volume title",
  skinHouseHold: "sku",
};
const lookup = { papaRecipe: "paparecipe", skinHouseHold: "theskinhouse", blancNature: "blancnature", numbuzin: "numbuzin" };
const string = s => typeof s === "string" && s.trim().length > 0;
const https = value => {
  if (!URL.canParse(value)) return false;
  const u = new URL(value);
  return u.protocol === "https:" && !u.username && !u.password && !u.port && !u.hash;
};

function validField(key, value) {
  if (["allowNew", "body"].includes(key)) return typeof value === "boolean";
  if (key === "parts") return Array.isArray(value) && value.length === 2 && value.every(n => Number.isInteger(n) && n > 0);
  if (["names", "sizes", "expected", "spelling"].includes(key))
    return Array.isArray(value) && value.length > 0 && value.every(string);
  if (key === "search") return value === "" || (string(value) && value.startsWith("?"));
  if (!string(value)) return false;
  if (key === "category") return ["toner", "serum", "moisturizer", "cleanser", "sunscreen"].includes(value);
  if (key === "volume") return normalizeOfficialOfferVolume(value) === value;
  if (key === "url" || key === "listingUrl") return https(value);
  return true;
}

function validate(row) {
  const { id, adapter, sku } = row;
  const reject = () => { throw new Error(`Invalid formula adapter evidence: ${id} (${adapter})`); };
  if (!string(adapter) || !Object.hasOwn(schema, adapter) || !string(id)) reject();
  const required = schema[adapter].split(" ");
  const allowed = new Set(["id", "adapter", ...required]);
  if (adapter === "duplicate") allowed.add("name");
  if (Object.keys(row).some(k => !allowed.has(k) || !validField(k, row[k])) ||
      required.some(k => !Object.hasOwn(row, k))) reject();
  if (sku && !(adapter === "purito" ? /^[a-z0-9]+$/iu : /^\d+$/u).test(sku)) reject();
  if (lookup[adapter]) {
    const [scope, brand, number, ...extra] = id.split(":");
    if (scope !== "lookup" || brand !== lookup[adapter] || extra.length || !/^\d+$/u.test(number) ||
        (sku && number !== sku) || (adapter === "numbuzin" && !new URL(row.url).pathname.endsWith(`/${number}/`))) reject();
  } else if (!/^listed:[a-f0-9]{24}$/u.test(id)) reject();

  if (adapter === "kopher" || adapter === "tirtir") {
    const u = new URL(row.url);
    const hosts = adapter === "kopher" ? ["kopher.co.kr"] : ["tirtir.co.kr", "www.tirtir.co.kr"];
    if (!hosts.includes(u.hostname) || u.search ||
        /^\/product\/[^/]+\/(\d+)\/category\/\d+\/display\/1\/$/u.exec(u.pathname)?.[1] !== sku) reject();
  }
  if (["phymongsheOffer", "wellageOffer"].includes(adapter)) {
    const u = new URL(row.url);
    const host = adapter === "phymongsheOffer" ? "phymongshe.co.kr" : "wellage.co.kr";
    if (![host, "m."+host, "www."+host].includes(u.hostname) || u.search ||
        /^\/product\/[^/]+\/(\d+)(?:\/category\/\d+\/display\/1)?\/$/u.exec(u.pathname)?.[1] !== sku) reject();
  }
  if (adapter === "kopher") {
    const [metric, dual] = row.sizes;
    if (row.sizes.length !== 2 || normalizeOfficialOfferVolume(metric) !== row.volume ||
        normalizeOfficialOfferVolume(dual.split("/")[0]) !== row.volume ||
        !/\/\s*\d+(?:\.\d+)?\s*(?:fl\.\s*)?oz\.$/iu.test(dual)) reject();
  }
  if (adapter === "irecipe" && new URL(row.url).searchParams.get("product_no") !== sku) reject();
  if (adapter === "duplicate" && row.names.length < 2) reject();
  if (adapter === "anua" && row.spelling.length !== 2) reject();
  if (adapter === "numbuzin" && (row.expected.length < 5 || row.expected.length > 135)) reject();
}

// Build once. Two listings may be distinct offers. Never infer identity from SKU alone.
export function indexReviewedProducts(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error("Empty formula adapter evidence");
  const index = new Map();
  for (const row of rows) {
    validate(row);
    if (index.has(row.id)) throw new Error(`Duplicate formula evidence: ${row.id}`);
    const copy = { ...row };
    for (const key of Object.keys(copy)) if (Array.isArray(copy[key])) copy[key] = Object.freeze([...copy[key]]);
    index.set(row.id, Object.freeze(copy));
  }
  return id => index.get(id);
}

export const reviewedProduct = indexReviewedProducts(JSON.parse(
  readFileSync(new URL("./reviewed-products.json", import.meta.url), "utf8")
));
