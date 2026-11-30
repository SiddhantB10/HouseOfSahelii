"use client";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";

const KEY = "hos-recent";
const MAX = 12;

function read(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((s): s is string => typeof s === "string" && /^[a-z0-9-]{1,80}$/.test(s)) : [];
  } catch {
    return [];
  }
}

/** Remembers that this product was viewed (in this browser only). Renders nothing. */
export function TrackView({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([slug, ...read().filter((s) => s !== slug)].slice(0, MAX)));
    } catch {
      // Storage blocked: nothing to remember.
    }
  }, [slug]);
  return null;
}

/** "Recently viewed" row. Hidden until there is something to show. */
export default function RecentlyViewed({ exclude, title = "Recently viewed" }: { exclude?: string; title?: string }) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const slugs = read().filter((s) => s !== exclude).slice(0, 8);
    if (slugs.length === 0) return;
    let cancelled = false;
    fetch(`/api/products?slugs=${encodeURIComponent(slugs.join(","))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { products: Product[] } | null) => {
        if (cancelled || !data) return;
        // Keep the order they were viewed in.
        setProducts(slugs.map((s) => data.products.find((p) => p.slug === s)).filter((p): p is Product => Boolean(p)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [exclude]);

  if (products.length === 0) return null;
  return (
    <section aria-label={title} style={{ display: "grid", gap: 18 }}>
      <header className="hero">
        <h2>{title}</h2>
      </header>
      <div className="rail">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </section>
  );
}
