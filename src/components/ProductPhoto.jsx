import { useState } from "react";
import bundledProductPhotos from "../data/bundledProductPhotos.json";
import officialProductPhotos from "../data/officialProductPhotos.json";

function Photo({ sources, alt, width, height, className, name }) {
  const [index, setIndex] = useState(0);
  const source = sources[index];
  if (!source) return <div aria-hidden="true" className={`grid content-center justify-items-center gap-1 overflow-hidden rounded-xl bg-stone-50 p-2 text-center text-stone-600 ${className ?? ""}`}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="m4 17 5-5 4 4 3-3 5 4" />
    </svg>
    <span className="max-w-full truncate text-[10px] leading-tight" title={name}>사진 없음</span>
  </div>;

  return <img key={source} src={source} alt={alt} width={width} height={height} loading="lazy"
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
  return <Photo key={JSON.stringify(sources)} name={product.name} {...{ sources, alt, width, height, className }} />;
}
