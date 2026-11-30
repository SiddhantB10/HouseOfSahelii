"use client";
import Link from "next/link";
import { useBag } from "@/components/BagProvider";
import { useBagProducts } from "@/components/useBagProducts";
import { inr, site } from "@/lib/config";

export default function BagPage() {
  const { setQty } = useBag();
  const { lines, subtotal, shipping, total, loading, failed } = useBagProducts();

  return (
    <main className="view narrow">
      <header className="hero">
        <div className="eyebrow">Your bag</div>
        <h1>{lines.length > 0 ? "Almost yours" : "Your bag is empty"}</h1>
      </header>

      {loading ? (
        <p className="note">Loading your bag…</p>
      ) : failed ? (
        <p className="error" role="alert" style={{ textAlign: "center" }}>
          We could not load your bag. Check your connection and refresh the page.
        </p>
      ) : lines.length === 0 ? (
        <p style={{ textAlign: "center", margin: 0 }}>
          <Link className="btn" href="/shop">
            Browse the shop
          </Link>
        </p>
      ) : (
        <section className="sheet glass">
          <div className="rows">
            {lines.map(({ product, qty }) => (
              <div className="row" key={product.slug}>
                <div style={{ minWidth: 0 }}>
                  <Link href={`/product/${product.slug}`} style={{ fontWeight: 500, textDecoration: "none" }}>
                    {product.name}
                  </Link>
                  <div className="muted">
                    {inr(product.price)} each
                    {qty >= product.stock ? " · all we have" : ""}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "none" }}>
                  <div className="qty">
                    <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => setQty(product.slug, qty - 1)}>
                      −
                    </button>
                    <span aria-live="polite">{qty}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${product.name}`}
                      disabled={qty >= Math.min(product.stock, 20)}
                      onClick={() => setQty(product.slug, qty + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="price" style={{ minWidth: 70, textAlign: "right" }}>
                    {inr(product.price * qty)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="rows">
            <div className="row">
              <span>Subtotal</span>
              <span className="price">{inr(subtotal)}</span>
            </div>
            <div className="row">
              <span>Shipping</span>
              <span className="price">{shipping === 0 ? "Free" : inr(shipping)}</span>
            </div>
            <div className="row">
              <span>Total</span>
              <span className="total">{inr(total)}</span>
            </div>
          </div>

          {shipping > 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Add {inr(site.freeShippingMin - subtotal)} more for free shipping.
            </p>
          ) : null}

          <Link className="btn" href="/checkout">
            Checkout
          </Link>
        </section>
      )}
    </main>
  );
}
