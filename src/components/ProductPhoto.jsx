import { useState } from "react";
import bundledProductPhotos from "../data/bundledProductPhotos.json";
import officialProductPhotos from "../data/officialProductPhotos.json";
import { getProductPhotoSource } from "./ProductPhotoSource";

// Brand identifiers are a separate fallback registry, never product-photo evidence.
// Commons describes these specific files as simple-text public-domain logos.
// Trademarks remain the property of their owners; display is for identification only.
const brandLogos = {
  "이니스프리": { image: "https://upload.wikimedia.org/wikipedia/commons/5/55/Innisfree_logo.png", source: "https://commons.wikimedia.org/wiki/File:Innisfree_logo.png" },
  "클라랑스": { image: "https://upload.wikimedia.org/wikipedia/commons/5/5f/Clarins_Logo.jpg", source: "https://commons.wikimedia.org/wiki/File:Clarins_Logo.jpg" },
};

function BrandFallback({ brand, logo, name, className }) {
  const [logoFailed, setLogoFailed] = useState(false);
  return <div className={`grid content-center justify-items-center gap-1 overflow-hidden rounded-xl bg-stone-50 p-2 text-center text-stone-600 ${className ?? ""}`}>
    {logo && !logoFailed ? <img src={logo.image} alt={`${brand} 브랜드 로고`} title={`브랜드 식별용 로고 · 출처: ${logo.source}`}
      loading="lazy" referrerPolicy="no-referrer" onError={() => setLogoFailed(true)} className="mx-auto max-h-12 w-full object-contain" />
      : brand ? <span className="w-full break-words text-xs font-semibold leading-tight" title={brand}>{brand}</span>
      : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="m4 17 5-5 4 4 3-3 5 4" />
      </svg>}
    <span className="max-w-full truncate text-[10px] leading-tight" title={name}>사진 없음</span>
  </div>;
}

function Photo({ sources, alt, width, height, className, name, attribution, brand, logo }) {
  const [index, setIndex] = useState(0);
  const source = sources[index];
  if (!source) return <BrandFallback {...{ brand, logo, name, className }} />;

  return <img key={source} src={source} alt={alt} title={attribution?.image === source ? `사진 출처: ${attribution.sourceName}` : undefined} width={width} height={height} loading="lazy"
    referrerPolicy="no-referrer" onError={() => setIndex(current => current === index ? current + 1 : current)} className={className} />;
}

export function ProductPhoto({ product, alt = product.name, width, height, className }) {
  const candidates = [officialProductPhotos[product.id], product.image].flatMap(source =>
    [bundledProductPhotos[source], source]);
  const sources = [...new Set(candidates.filter(source => typeof source === "string" &&
    /^(?:\/(?!\/)|https:\/\/)/.test(source) &&
    !/empty[_-]?thumb|placeholder|no[_-]?image|default[_-]?image/i.test(source)))];
  // Bundled, identity-checked photos avoid retailer hotlink failures.
  sources.sort((a, b) => Number(b.startsWith("/")) - Number(a.startsWith("/")));
  const brand = typeof product.brand === "string" ? product.brand.trim() : "";
  const logo = Object.prototype.hasOwnProperty.call(brandLogos, brand) ? brandLogos[brand] : undefined;
  return <Photo key={JSON.stringify([sources, brand, logo?.image])} name={product.name} attribution={getProductPhotoSource(product)} {...{ sources, alt, width, height, className, brand, logo }} />;
}
