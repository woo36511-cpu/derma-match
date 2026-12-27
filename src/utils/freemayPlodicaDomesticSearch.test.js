import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:05f47c6beac577ce8b091184",
    "name": "프리메이 리얼 딥 클렌징오일",
    "brand": "프리메이",
    "brandAlias": "freemay",
    "category": "cleanser",
    "volume": "330ml",
    "sourceProductId": "8800249800148",
    "listingUrl": "https://www.i-beautyleader.com/shop/item.php?it_id=8800249800148",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:877a95490e4df51caea5304f",
    "name": "플로디카 굿 투 리프레싱 클렌징오일",
    "brand": "플로디카",
    "brandAlias": "plodica",
    "category": "cleanser",
    "volume": "195ml",
    "sourceProductId": "D698581657",
    "listingUrl": "https://itempage3.auction.co.kr/DetailView.aspx?itemno=D698581657",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:13c736f9847dcc10fccc49a5",
    "name": "플로디카 유스업 앰플",
    "brand": "플로디카",
    "brandAlias": "plodica",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "D698582926",
    "listingUrl": "https://itempage3.auction.co.kr/DetailView.aspx?itemno=D698582926",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:6cb536cbcbfc2c34a2f041f3",
    "name": "플로디카 얼웨이즈 유스 크림",
    "brand": "플로디카",
    "brandAlias": "plodica",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "D698582501",
    "listingUrl": "https://itempage3.auction.co.kr/DetailView.aspx?itemno=D698582501",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("finds and restores domestic search listing $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const query = [listing.name, listing.volume].filter(Boolean).join(" ");
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formulas[product.id]).toBeUndefined();
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
