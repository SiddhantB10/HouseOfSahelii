"use client";
import Link from "next/link";
import { inr } from "@/lib/config";
import { fromPrice, hasVariants } from "@/lib/lines";
import type { Product } from "@/lib/types";
import AddToBag from "./AddToBag";
import ProductArt, { artVariant } from "./ProductArt";
import WishButton from "./WishButton";

/** One product in a grid or row: photo, name, price, and a quick add. */
export default function ProductCard({ product }: { product: Product }) {
  const options = hasVariants(product);
  const { price, varies } = fromPrice(product);
  const off = product.mrp && product.mrp > price ? Math.round(((product.mrp - price) / product.mrp) * 100) : 0;
  const href = `/product/${product.slug}`;
  const soldOut = product.stock <= 0;

  return (
    <article className={"card glass glint art-" + artVariant(product.slug)} data-soldout={soldOut ? "" : undefined}>
      <div className="card-media">
        <Link className="art" href={href} aria-label={product.name} tabIndex={-1}>
          <ProductArt product={product} />
        </Link>
        {soldOut ? (
          <span className="badge">Sold out</span>
        ) : off >= 5 ? (
          <span className="badge">{off}% off</span>
        ) : product.stock <= 3 ? (
          <span className="badge">Only {product.stock} left</span>
        ) : null}
        <WishButton slug={product.slug} name={product.name} className="wish on-card glass" />
      </div>
      <div className="card-body">
        <span className="cat">{product.category}</span>
        <h3>
          <Link href={href}>{product.name}</Link>
        </h3>
        <span className="price">
          {varies ? "From " : ""}
          {inr(price)}
          {product.mrp && product.mrp > price ? <s>{inr(product.mrp)}</s> : null}
        </span>
        <div className="card-action">
          {soldOut ? null : options ? (
            <Link className="card-choose" href={href}>
              Choose options
            </Link>
          ) : (
            <AddToBag itemKey={product.slug} price={product.price} stock={product.stock} compact />
          )}
        </div>
      </div>
    </article>
  );
}
