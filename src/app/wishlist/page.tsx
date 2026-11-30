"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/components/WishlistProvider";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const { slugs, ready } = useWishlist();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  const key = [...slugs].sort().join(",");

  useEffect(() => {
    if (!ready) return;
    if (!key) {
      setProducts([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/products?slugs=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load failed"))))
      .then((d: { products: Product[] }) => {
        if (!cancelled) setProducts(d.products);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key, ready]);

  // Keep the order the customer saved them in.
  const shown = (products ?? [])
    .filter((p) => slugs.includes(p.slug))
    .sort((a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug));

  return (
    <main className="view">
      <header className="hero">
        <div className="eyebrow">Wishlist</div>
        <h1>{shown.length > 0 ? "Saved for later" : "Nothing saved yet"}</h1>
        {shown.length === 0 && products !== null ? (
          <p className="lede">Tap the heart on anything you love and it will wait for you here.</p>
        ) : null}
      </header>

      {failed ? (
        <p className="error" role="alert" style={{ textAlign: "center" }}>
          We could not load your wishlist. Check your connection and refresh the page.
        </p>
      ) : products === null ? (
        <p className="note">Loading your wishlist…</p>
      ) : shown.length > 0 ? (
        <div className="cards">
          {shown.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <p style={{ textAlign: "center", margin: 0 }}>
          <Link className="btn" href="/shop">
            Browse the shop
          </Link>
        </p>
      )}
    </main>
  );
}
