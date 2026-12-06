import productPhotoSources from "../data/productPhotoSources.json";
import officialProductPhotos from "../data/officialProductPhotos.json";

export function getProductPhotoSource(product, records = productPhotoSources, photos = officialProductPhotos) {
  const record = records[product.id];
  if (!record || record.image !== photos[product.id] || !record.sourceName) return null;
  try {
    const page = new URL(record.sourcePage);
    if (page.protocol !== "https:" || page.username || page.password || page.port) return null;
    return record;
  } catch { return null; }
}

export function ProductPhotoSource({ product }) {
  const record = getProductPhotoSource(product);
  if (!record) return null;
  return <a href={record.sourcePage} target="_blank" rel="noopener noreferrer" className="text-xs text-slate-600 underline underline-offset-2">사진 출처: {record.sourceName}</a>;
}
