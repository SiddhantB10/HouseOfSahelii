"use client";
import { useEffect, useMemo, useState } from "react";
import { shippingFor } from "@/lib/config";
import type { Product } from "@/lib/types";
import { useBag } from "./BagProvider";

export type BagLine = { product: Product; qty: number };

/** Loads current price and stock for everything in the bag. */
export function useBagProducts() {
  const { items, ready } = useBag();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const slugs = useMemo(() => Object.keys(items).sort().join(","), [items]);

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

  const lines: BagLine[] = products
    .filter((p) => items[p.slug] > 0)
    .map((p) => ({ product: p, qty: Math.min(items[p.slug], Math.max(p.stock, 0)) }))
    .filter((l) => l.qty > 0);
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const shipping = shippingFor(subtotal); // before any coupon; checkout recalculates

  return { lines, subtotal, shipping, total: subtotal + shipping, loading: loading || !ready, failed };
}
