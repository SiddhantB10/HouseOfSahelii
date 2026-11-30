"use client";
import Link from "next/link";
import { inr } from "@/lib/config";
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

  return (
    <article className={"card art-" + artVariant(product.slug)} onPointerMove={tilt} onPointerLeave={rest}>
      <Link className="art" href={`/product/${product.slug}`} aria-label={product.name} tabIndex={-1}>
        <ProductArt product={product} />
      </Link>
      <span className="sheen" aria-hidden="true" />
      <WishButton slug={product.slug} name={product.name} className="wish on-card glass" />
      <div className="panel glass">
        <div className="meta">
          <span className="cat">{product.category}</span>
          <span className="price">
            {product.mrp && product.mrp > product.price ? <s>{inr(product.mrp)}</s> : null}
            {inr(product.price)}
          </span>
        </div>
        <h3>
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="stage">
          <AddToBag slug={product.slug} price={product.price} stock={product.stock} />
        </div>
      </div>
    </article>
  );
}
