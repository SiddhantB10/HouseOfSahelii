"use client";
import { useEffect, useMemo, useState } from "react";
import { shippingFor } from "@/lib/config";
import { findVariant, hasVariants, lineName, linePrice, lineStock, parseLineKey } from "@/lib/lines";
import type { Product, Variant } from "@/lib/types";
import { useBag } from "./BagProvider";

export type BagLine = {
  key: string; // the bag key: "slug" or "slug~variant"
  product: Product;
  variant: Variant | null;
  name: string;
  price: number;
  stock: number;
  qty: number;
};

/** Loads current price and stock for everything in the bag. */
export function useBagProducts() {
  const { items, ready } = useBag();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const slugs = useMemo(
    () => [...new Set(Object.keys(items).map((k) => parseLineKey(k).slug))].sort().join(","),
    [items],
  );

  useEffect(() => {
    if (!ready) return;
    if (!slugs) {
      setProducts([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetch(`/api/products?slugs=${encodeURIComponent(slugs)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load failed"))))
      .then((data: { products: Product[] }) => {
        if (cancelled) return;
        setProducts(data.products);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slugs, ready]);

  const lines: BagLine[] = [];
  for (const [key, wanted] of Object.entries(items)) {
    const { slug, variant: vKey } = parseLineKey(key);
    const product = products.find((p) => p.slug === slug);
    if (!product || wanted <= 0) continue;
    const variant = findVariant(product, vKey);
    // An option that no longer exists, or a plain line for a product that now has options.
    if (hasVariants(product) !== Boolean(variant)) continue;
    const stock = lineStock(product, variant);
    const qty = Math.min(wanted, Math.max(stock, 0));
    if (qty <= 0) continue;
    lines.push({
      key,
      product,
      variant,
      name: lineName(product, variant),
      price: linePrice(product, variant),
      stock,
      qty,
    });
  }
  // Lines in the bag that can no longer be bought (sold out or removed), so the bag can say so.
  const unavailable = loading || failed ? 0 : Object.keys(items).length - lines.length;
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const shipping = shippingFor(subtotal); // before any coupon; checkout recalculates

  return {
    lines,
    unavailable,
    subtotal,
    shipping,
    total: subtotal + shipping,
    loading: loading || !ready,
    failed,
  };
}
