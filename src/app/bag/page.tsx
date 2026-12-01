"use client";
import Link from "next/link";
import { useBag } from "@/components/BagProvider";
import FreeShippingBar from "@/components/FreeShippingBar";
import ProductArt, { artVariant } from "@/components/ProductArt";
import { useBagProducts } from "@/components/useBagProducts";
import { inr } from "@/lib/config";

export default function BagPage() {
  const { items, setQty } = useBag();

  // The line fades and slides away first, so the change reads as "removed", not as a jump.
  const remove = (key: string, el: HTMLElement | null) => {
    const row = el?.closest<HTMLElement>(".bag-line");
    if (!row || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setQty(key, 0);
      return;
    }
    row
      .animate(
        [
          { opacity: 1, transform: "translateX(0)" },
          { opacity: 0, transform: "translateX(-24px)" },
        ],
        { duration: 200, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
      )
      .finished.then(() => setQty(key, 0));
  };
  const { lines, unavailable, subtotal, shipping, total, loading, failed } = useBagProducts();

  // Drop lines that can no longer be bought (sold out, removed, or an option that no longer exists).
  const tidy = () => {
    const keep = new Set(lines.map((l) => l.key));
    for (const key of Object.keys(items)) if (!keep.has(key)) setQty(key, 0);
  };

  return (
    <main className="view narrow">
      <header className="hero">
        <h1>{lines.length > 0 ? "Almost yours" : "Your bag is empty"}</h1>
      </header>

      {loading ? (
        <p className="note">Loading your bag…</p>
      ) : failed ? (
        <p className="error" role="alert" style={{ textAlign: "center" }}>
          We could not load your bag. Check your connection and refresh the page.
        </p>
      ) : lines.length === 0 ? (
        <div style={{ display: "grid", gap: 14, justifyItems: "center" }}>
          {unavailable > 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              What was in your bag has sold out.{" "}
              <button type="button" className="link" onClick={tidy}>
                Clear it
              </button>
            </p>
          ) : null}
          <Link className="btn" href="/shop">
            Browse the shop
          </Link>
        </div>
      ) : (
        <section className="sheet glass">
          <FreeShippingBar amount={subtotal} />

          {unavailable > 0 ? (
            <p className="banner" role="status">
              {unavailable === 1 ? "1 item" : `${unavailable} items`} in your bag sold out or changed, and{" "}
              {unavailable === 1 ? "was" : "were"} left out.{" "}
              <button type="button" className="link" onClick={tidy}>
                Remove {unavailable === 1 ? "it" : "them"}
              </button>
            </p>
          ) : null}

          <div className="rows">
            {lines.map((l) => (
              <div className="row bag-line" key={l.key}>
                <Link
                  href={`/product/${l.product.slug}`}
                  className={"bag-thumb art-" + artVariant(l.product.slug)}
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <span className="art">
                    <ProductArt product={l.product} />
                  </span>
                </Link>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Link href={`/product/${l.product.slug}`} style={{ fontWeight: 500, textDecoration: "none" }}>
                    {l.product.name}
                  </Link>
                  <div className="muted">
                    {l.variant ? `${l.variant.label} · ` : ""}
                    {inr(l.price)} each
                    {l.qty >= l.stock ? " · all we have" : l.stock <= 3 ? ` · only ${l.stock} left` : ""}
                  </div>
                  <button type="button" className="link small-link" onClick={(e) => remove(l.key, e.currentTarget)}>
                    Remove
                  </button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "none" }}>
                  <div className="qty">
                    <button
                      type="button"
                      aria-label={`Remove one ${l.name}`}
                      onClick={(e) => (l.qty <= 1 ? remove(l.key, e.currentTarget) : setQty(l.key, l.qty - 1))}
                    >
                      −
                    </button>
                    <span aria-live="polite">{l.qty}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${l.name}`}
                      disabled={l.qty >= Math.min(l.stock, 20)}
                      onClick={() => setQty(l.key, l.qty + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="price" style={{ minWidth: 70, textAlign: "right" }}>
                    <span key={l.price * l.qty} className="num-tick">{inr(l.price * l.qty)}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="rows">
            <div className="row">
              <span>Subtotal</span>
              <span className="price"><span key={subtotal} className="num-tick">{inr(subtotal)}</span></span>
            </div>
            <div className="row">
              <span>Shipping</span>
              <span className="price"><span key={shipping} className="num-tick">{shipping === 0 ? "Free" : inr(shipping)}</span></span>
            </div>
            <div className="row">
              <span>Total</span>
              <span className="total"><span key={total} className="num-tick">{inr(total)}</span></span>
            </div>
          </div>

          <Link className="btn" href="/checkout">
            Checkout
          </Link>
          <p className="muted trust" style={{ margin: 0 }}>
            Secure payment by UPI, cards and net banking · Cash on delivery available
          </p>
        </section>
      )}
    </main>
  );
}
