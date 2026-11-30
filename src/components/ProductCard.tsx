"use client";
import Link from "next/link";
import { inr } from "@/lib/config";
import { fromPrice, hasVariants } from "@/lib/lines";
import type { Product } from "@/lib/types";
import AddToBag from "./AddToBag";
import ProductArt, { artVariant } from "./ProductArt";
import WishButton from "./WishButton";

export default function ProductCard({ product }: { product: Product }) {
  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    c.style.setProperty("--ry", (x - 0.5) * 12 + "deg");
    c.style.setProperty("--rx", (0.5 - y) * 10 + "deg");
    c.style.setProperty("--mx", x * 100 + "%");
    c.style.setProperty("--my", y * 100 + "%");
  };
  const rest = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  const options = hasVariants(product);
  const { price, varies } = fromPrice(product);
  const off = product.mrp && product.mrp > price ? Math.round(((product.mrp - price) / product.mrp) * 100) : 0;
  const href = `/product/${product.slug}`;

  return (
    <article className={"card art-" + artVariant(product.slug)} onPointerMove={tilt} onPointerLeave={rest}>
      <Link className="art" href={href} aria-label={product.name} tabIndex={-1}>
        <ProductArt product={product} />
      </Link>
      <span className="sheen" aria-hidden="true" />
      {product.stock <= 0 ? (
        <span className="badge glass">Sold out</span>
      ) : off >= 5 ? (
        <span className="badge glass">{off}% off</span>
      ) : product.stock <= 3 ? (
        <span className="badge glass">Only {product.stock} left</span>
      ) : null}
      <WishButton slug={product.slug} name={product.name} className="wish on-card glass" />
      <div className="panel glass">
        <div className="meta">
          <span className="cat">{product.category}</span>
          <span className="price">
            {product.mrp && product.mrp > price ? <s>{inr(product.mrp)}</s> : null}
            {varies ? "From " : ""}
            {inr(price)}
          </span>
        </div>
        <h3>
          <Link href={href}>{product.name}</Link>
        </h3>
        <div className="stage">
          {options ? (
            product.stock > 0 ? (
              <Link className="atb-choose" href={href}>
                Choose options
              </Link>
            ) : (
              <span className="soldout">Sold out</span>
            )
          ) : (
            <AddToBag itemKey={product.slug} price={product.price} stock={product.stock} />
          )}
        </div>
      </div>
    </article>
  );
}
