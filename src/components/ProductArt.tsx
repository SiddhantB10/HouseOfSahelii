// Product and category artwork used until a product has a real photo.
import type { Product } from "@/lib/types";

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function CategoryIcon({ category }: { category: string }) {
  const c = category.toLowerCase();
  if (c.includes("candle")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <path fill="currentColor" stroke="none" d="M100 22c13 16 18 26 18 36a18 18 0 0 1-36 0c0-10 5-20 18-36z" />
        <path d="M100 76v16" />
        <rect x="66" y="92" width="68" height="84" rx="8" />
        <path strokeWidth="2" d="M66 114c12 8 22-8 34 0s22-8 34 0" />
        <path d="M46 176h108" />
      </svg>
    );
  }
  if (c.includes("toy") || c.includes("kid")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <circle cx="62" cy="58" r="20" />
        <circle cx="138" cy="58" r="20" />
        <circle cx="100" cy="104" r="56" />
        <ellipse cx="100" cy="122" rx="22" ry="16" strokeWidth="2" />
        <g fill="currentColor" stroke="none">
          <circle cx="80" cy="92" r="6" />
          <circle cx="120" cy="92" r="6" />
          <ellipse cx="100" cy="114" rx="7" ry="5" />
        </g>
        <path strokeWidth="2" d="M100 119v8" />
      </svg>
    );
  }
  if (c.includes("cutlery") || c.includes("spoon") || c.includes("fork")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <path d="M60 24v40c0 12 8 20 16 20v92" />
        <path d="M76 24v36M92 24v40c0 12-8 20-16 20" />
        <ellipse cx="132" cy="54" rx="20" ry="30" />
        <path d="M132 84v92" />
      </svg>
    );
  }
  if (c.includes("key")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <circle cx="100" cy="38" r="20" />
        <path d="M100 58v18" />
        <path d="M68 160v-48c0-18 18-26 32-36 14 10 32 18 32 36v48z" />
        <path fill="currentColor" strokeWidth="2" d="M100 143c-17-12-16-29-6-29 4 0 6 3 6 6 0-3 2-6 6-6 10 0 11 17-6 29z" />
        <path strokeWidth="2" d="M94 160l-4 28M100 160v31M106 160l4 28" />
      </svg>
    );
  }
  if (c.includes("jewel") || c.includes("earring")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <circle cx="100" cy="30" r="10" fill="currentColor" />
        <circle cx="100" cy="30" r="20" strokeWidth="2" strokeDasharray="3 6" />
        <path d="M100 50v12" />
        <path d="M52 142c0-46 24-72 48-80 24 8 48 34 48 80z" />
        <path strokeWidth="2" d="M86 108l14-14 14 14-14 14z" />
        <g fill="currentColor" stroke="none">
          <circle cx="58" cy="158" r="6" />
          <circle cx="79" cy="158" r="6" />
          <circle cx="100" cy="158" r="6" />
          <circle cx="121" cy="158" r="6" />
          <circle cx="142" cy="158" r="6" />
          <circle cx="100" cy="182" r="9" />
        </g>
      </svg>
    );
  }
  if (c.includes("crock") || c.includes("cup") || c.includes("serve")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <path d="M28 166q72 22 144 0" />
        <path d="M50 86h100c0 42-18 66-50 66s-50-24-50-66z" />
        <path d="M150 98c28-2 30 34-4 34" />
        <path strokeWidth="2" d="M58 106h84" />
        <g strokeWidth="2.5">
          <path d="M80 72c-9-11 9-22 0-34" />
          <path d="M100 72c-9-11 9-22 0-34" />
          <path d="M120 72c-9-11 9-22 0-34" />
        </g>
      </svg>
    );
  }
  if (c.includes("light") || c.includes("lantern") || c.includes("lamp")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <path d="M100 14v20" />
        <path d="M72 50c0-10 12-16 28-16s28 6 28 16z" />
        <path d="M66 50h68l8 104H58z" />
        <path d="M58 154h84l-8 22H66z" />
        <path strokeWidth="2" d="M86 132v-40c0-10 6-16 14-22 8 6 14 12 14 22v40z" />
        <path fill="currentColor" stroke="none" d="M100 104c7 8 9 13 9 18a9 9 0 0 1-18 0c0-5 2-10 9-18z" />
      </svg>
    );
  }
  if (c.includes("christmas") || c.includes("xmas")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <path d="M100 14v22" />
        <rect x="86" y="36" width="28" height="16" rx="4" />
        <circle cx="100" cy="116" r="64" />
        <path strokeWidth="2" d="M40 100q60 26 120 0M44 136q56 22 112 0" />
        <path fill="currentColor" stroke="none" d="M100 96q3 17 20 20-17 3-20 20-3-17-20-20 17-3 20-20z" />
      </svg>
    );
  }
  if (c.includes("diwali") || c.includes("decor") || c.includes("festive")) {
    return (
      <svg viewBox="0 0 200 200" {...line}>
        <path fill="currentColor" stroke="none" d="M100 30c16 20 22 32 22 44a22 22 0 0 1-44 0c0-12 6-24 22-44z" />
        <path d="M30 116h140c0 34-30 56-70 56s-70-22-70-56z" />
        <path strokeWidth="2" d="M52 132q48 20 96 0" />
        <path d="M100 96v20" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 200" {...line}>
      <rect x="40" y="86" width="120" height="86" rx="6" />
      <rect x="30" y="62" width="140" height="26" rx="6" />
      <path d="M100 62v110" />
      <path d="M100 62c-30-34-58-10-30 0zM100 62c30-34 58-10 30 0z" />
    </svg>
  );
}

export function artVariant(slug: string): "a" | "b" | "c" {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return (["a", "b", "c"] as const)[h % 3];
}

export default function ProductArt({ product, image }: { product: Product; image?: string }) {
  const src = image ?? product.images[0];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={product.name} loading="lazy" />;
  }
  // No photo yet: a deliberate typographic card, the piece's own name on its category's colour,
  // so no two products look alike and nothing pretends to be a photo
  return (
    <span className="ph" data-tone={toneFor(product.category)}>
      <span className="ph-name">{product.name}</span>
      <span className="ph-initial" aria-hidden="true">
        {product.name.charAt(0)}
      </span>
      <span className="ph-note">Photo coming soon</span>
    </span>
  );
}

/** One flat brand colour per category, the same everywhere the category appears. */
function toneFor(category: string): "wine" | "rose" | "gold" {
  let h = 0;
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.toLowerCase().charCodeAt(i)) >>> 0;
  return (["wine", "rose", "gold"] as const)[h % 3];
}

/** The same gradient artwork, for a category tile. */
export function CategoryArt({ name }: { name: string }) {
  return (
    <>
      <i />
      <i />
      <i />
      <b className="grain" />
      <CategoryIcon category={name} />
    </>
  );
}
