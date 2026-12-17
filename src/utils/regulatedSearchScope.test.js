import { products } from "../data/products";
import retail from "../data/retailRoutineLookup.json";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import formulaSources from "../data/listedFormulaSources.json";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import qualificationListings from "./qualificationListings";
import { getRoutineLookupProduct, getSearchableRoutinePhotoAuditEntries, exactRoutineLookupProducts, getExcludedCleanserBalmAuditEntries } from "./routineLookup";

const regulatedIds = [
  "listed:86f1f719270bec78aa2be9da",
  "listed:60a0826d2f56a2daea0d8c3e",
  "listed:c666de3fba6f58657eb4b90c",
  "listed:3b54f49300a0763953e6a296",
  "listed:cb3a24c22b1109a0fe9aba2f",
  "listed:3c514edc37fa2f05d67357e4",
  "listed:7887b8db81ab4dae958bf39d",
  "listed:1fd48165a37de07e234591dc",
  "listed:4c4e8bcea8e2196e021be38c",
];

test.each([
  "lookup:cellfusionc:567",
  "lookup:cellfusionc:636",
  "lookup:iope:56",
  "lookup:skin1004:349",
  "listed:c55c7b698329c546092dca31",
  "listed:6d3472cb21bcc37f540a66b0",
])("finds %s as sunscreen and keeps saved lookup working", id => {
  const item = getRoutineLookupProduct(id);
  expect(item.category).toBe("sunscreen");
  expect(exactRoutineLookupProducts(item.name, "sunscreen")).toContain(item);
  expect(exactRoutineLookupProducts(item.name, "serum")).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item)).id).toBe(id);
});

test.each(regulatedIds)("keeps %s accessible from a saved routine", id => {
  const item = getRoutineLookupProduct(id);
  expect(item.id).toBe(id);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item)).id).toBe(id);
});

test("keeps explicitly labelled medicines, quasi-drugs and devices out of cosmetic search and listed qualification", () => {
  const catalog = [...retail, ...base.products, ...expansion.products];
  const candidates = catalog.filter(item => /의약품|의약외품|의료기기|센테카솔|센텔라스카\s*연고|마데케어\s*연고/u.test(item.name));
  expect(candidates.map(item => item.id)).toEqual(expect.arrayContaining(regulatedIds));
  const searchable = new Set(getSearchableRoutinePhotoAuditEntries().map(item => item.id));
  const qualified = new Set(qualificationListings(base, expansion, retail, formulaSources).products.map(item => item.id));
  const approved = new Set(products.map(item => item.id));
  const leaked = candidates.filter(item => !getAdultFacialScopeIssue(item) || searchable.has(item.id) ||
    qualified.has(item.id) || approved.has(item.id));
  expect(leaked).toEqual([]);
});

test("has no explicit SPF or sun serum labels in the serum category", () => {
  const catalog = [...retail, ...base.products, ...expansion.products];
  expect(catalog.filter(item => item.category === "serum" &&
    /[선썬]\s*세럼|(?:^|\s)[선썬]\s*앰플|spf\s*\d|자외선\s*차단/iu.test(item.name))).toEqual([]);
});

test("excludes confirmed lash products from facial search and qualification while restoring saved IDs", () => {
  const ids = [
    "lookup:avca:338",
    "lookup:benton:520",
    "lookup:benton:845",
    "lookup:cosnori:274",
    "lookup:doctoralthea:611",
    "listed:57d941e24efde777c67a4a92",
    "listed:04c6af9db86c4262af69aab8",
  ];
  const searchable = new Set(getSearchableRoutinePhotoAuditEntries().map(item => item.id));
  const qualified = new Set(qualificationListings(base, expansion, retail, formulaSources).products
    .filter(item => !getAdultFacialScopeIssue(item)).map(item => item.id));
  const approved = new Set(products.map(item => item.id));
  for (const id of ids) {
    const item = getRoutineLookupProduct(id);
    expect(getAdultFacialScopeIssue(item)).toBe("속눈썹 또는 눈썹 전용 제품");
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))?.id).toBe(id);
    expect(exactRoutineLookupProducts(item.name, item.category)).not.toContain(item);
    expect(searchable.has(id)).toBe(false);
    expect(qualified.has(id)).toBe(false);
    expect(approved.has(id)).toBe(false);
  }
});


test("explicit cleansing balms stay out of new search and remain available for saved routines", () => {
  const excluded = getExcludedCleanserBalmAuditEntries();
  expect(excluded.length).toBeGreaterThan(0);
  const searchable = new Set(getSearchableRoutinePhotoAuditEntries().map(p => p.id));
  for (const row of excluded) {
    const p = getRoutineLookupProduct(row.id);
    expect(p?.id).toBe(row.id);
    expect(getAdultFacialScopeIssue(p)).toBe("클렌징밤 제외 범위");
    expect(searchable.has(row.id)).toBe(false);
    expect(exactRoutineLookupProducts(p.name,p.category).some(x => x.id === row.id)).toBe(false);
  }
  expect(getAdultFacialScopeIssue({category:"moisturizer",name:"보습 밤"})).toBeNull();
  expect(getAdultFacialScopeIssue({category:"cleanser",name:"클렌징 밀크"})).toBeNull();
});

test("confirmed melting balm-to-foam and alternate English cleanser balm do not leak into new search",()=>{
  const searchable=new Set(getSearchableRoutinePhotoAuditEntries().map(p=>p.id));
  for(const id of ["lookup:drceuracle:1529","lookup:ceraveus:makeup-removing-cleanser-balm"]){
    const item=expansion.products.find(p=>p.id===id);
    expect(item).toBeDefined();
    expect(getAdultFacialScopeIssue(item)).toBe("클렌징밤 제외 범위");
    expect(searchable.has(id)).toBe(false);
    expect(getRoutineLookupProduct(id)?.id).toBe(id);
    expect(exactRoutineLookupProducts(item.name,item.category).some(x=>x.id===id)).toBe(false);
  }
  const foam=expansion.products.find(p=>p.id==="lookup:belif:800");
  expect(getAdultFacialScopeIssue(foam)).toBeNull();
});

test("excludes explicit balm-to-foam retail variants but retains saved IDs and ordinary foams",()=>{
  const searchable=new Set(getSearchableRoutinePhotoAuditEntries().map(p=>p.id));
  const excluded=new Set(getExcludedCleanserBalmAuditEntries().map(p=>p.id));
  const qualified=new Set(qualificationListings(base, expansion, retail, formulaSources).products
    .filter(item=>!getAdultFacialScopeIssue(item)).map(item=>item.id));
  for(const id of ["listed:1ee5fe04c06d14193090acb7","listed:93262001c4135ff10b571d82"]){
    const row=retail.find(p=>p.id===id);
    expect(row).toBeDefined();
    expect(getAdultFacialScopeIssue(row)).toBe("클렌징밤 제외 범위");
    expect(excluded.has(id)).toBe(true);
    expect(searchable.has(id)).toBe(false);
    expect(qualified.has(id)).toBe(false);
    const saved=getRoutineLookupProduct(id);
    expect(saved?.id).toBe(id);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(saved))?.id).toBe(id);
    expect(exactRoutineLookupProducts(saved.name,saved.category).some(x=>x.id===id)).toBe(false);
  }
  expect(getAdultFacialScopeIssue({category:"cleanser",name:"Oil Balm-to-Foam"})).toBe("클렌징밤 제외 범위");
  expect(getAdultFacialScopeIssue({category:"cleanser",name:"오일 투 폼"})).toBeNull();
  expect(getAdultFacialScopeIssue({category:"cleanser",name:"빌리프 모이스춰라이징 밤 클라우드 클렌저"})).toBeNull();
  expect(getAdultFacialScopeIssue({category:"moisturizer",name:"나이트 리커버리 오일 밤"})).toBeNull();
});
