// Bag lines: one product, or one option (colour, size...) of a product.
// Safe to import from both server and browser code.
import type { Product, Variant } from "./types";

/** The bag stores each line under "slug" or "slug~variantKey". */
export function lineKey(slug: string, variant?: string | null): string {
  return variant ? `${slug}~${variant}` : slug;
}

export function parseLineKey(key: string): { slug: string; variant: string | null } {
  const i = key.indexOf("~");
  return i === -1 ? { slug: key, variant: null } : { slug: key.slice(0, i), variant: key.slice(i + 1) };
}

export function hasVariants(p: Product): boolean {
  return Array.isArray(p.variants) && p.variants.length > 0;
}

export function findVariant(p: Product, key: string | null | undefined): Variant | null {
  if (!key || !hasVariants(p)) return null;
  return p.variants.find((v) => v.key === key) ?? null;
}

export function linePrice(p: Product, v: Variant | null): number {
  return v && typeof v.price === "number" ? v.price : p.price;
}

export function lineStock(p: Product, v: Variant | null): number {
  return v ? v.stock : p.stock;
}

export function lineName(p: Product, v: Variant | null): string {
  return v ? `${p.name} (${v.label})` : p.name;
}

/** Lowest price across a product's options, for "From ₹..." labels. */
export function fromPrice(p: Product): { price: number; varies: boolean } {
  if (!hasVariants(p)) return { price: p.price, varies: false };
  const prices = p.variants.map((v) => linePrice(p, v));
  const min = Math.min(...prices);
  return { price: min, varies: prices.some((x) => x !== min) };
}
