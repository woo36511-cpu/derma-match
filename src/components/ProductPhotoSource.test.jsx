import { getProductPhotoSource } from "./ProductPhotoSource";
test("attribution matches the actual approved image and exact source", () => {
  const p={id:"p"};
  const r={image:"https://example.com/p.jpg",sourceName:"Brand",sourcePage:"https://example.com/product/1"};
  expect(getProductPhotoSource(p,{p:r},{p:r.image})).toEqual(r);
  expect(getProductPhotoSource(p,{p:r},{p:"https://example.com/other.jpg"})).toBeNull();
  expect(getProductPhotoSource(p,{p:{...r,sourcePage:"javascript:alert(1)"}},{p:r.image})).toBeNull();
});
