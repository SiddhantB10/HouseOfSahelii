"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { inr } from "@/lib/config";
import { hasVariants, lineKey, linePrice, lineStock } from "@/lib/lines";
import type { Product } from "@/lib/types";
import AddToBag from "./AddToBag";
import WishButton from "./WishButton";

/**
 * Price, option picker, add to bag and wishlist for one product. On phones, a slim bar
 * with the price and Add to bag stays at the bottom once this box scrolls out of view.
 */
export default function BuyBox({ product }: { product: Product }) {
  const options = hasVariants(product) ? product.variants : [];
  // Start on the first option that is in stock.
  const [picked, setPicked] = useState<string | null>(
    options.length ? (options.find((v) => v.stock > 0) ?? options[0]).key : null,
  );
  const variant = options.find((v) => v.key === picked) ?? null;
  const price = linePrice(product, variant);
  const stock = lineStock(product, variant);
  const off = product.mrp && product.mrp > price ? Math.round(((product.mrp - price) / product.mrp) * 100) : 0;
  const itemKey = lineKey(product.slug, picked);

  const box = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const el = box.current;
    if (!el) return;
    // Show the bar only after the box has scrolled up past the top, not before reaching it.
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="buybox" ref={box}>
      <p className="total" style={{ margin: 0 }}>
        <span key={price} className="num-tick">{inr(price)}</span>
        {off ? (
          <>
            <s className="mrp">{inr(product.mrp as number)}</s>
            <span className="off">{off}% off</span>
          </>
        ) : null}
      </p>

      {options.length ? (
        <fieldset className="options">
          <legend>
            {variant ? (
              <>
                Option: <b>{variant.label}</b>
              </>
            ) : (
              "Choose an option"
            )}
          </legend>
          <div className="option-list">
            {options.map((v) => (
              <button
                key={v.key}
                type="button"
                className="option"
                aria-pressed={v.key === picked}
                data-soldout={v.stock <= 0 ? "" : undefined}
                onClick={() => setPicked(v.key)}
              >
                {v.label}
                {v.stock <= 0 ? <span className="sr-only"> (sold out)</span> : null}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <AddToBag key={picked ?? "plain"} itemKey={itemKey} price={price} stock={stock} />
        <WishButton slug={product.slug} name={product.name} className="wish glass" />
      </div>
      {stock > 0 && stock <= 5 ? <p className="hurry">Only {stock} left</p> : null}

      {mounted
        ? createPortal(
            <div className="buybar glass glint" data-show={past ? "" : undefined} aria-hidden={!past} inert={!past}>
              <div className="buybar-text">
                <b>{product.name}</b>
                <span>
                  {variant ? `${variant.label} · ` : ""}
                  <span key={price} className="num-tick">{inr(price)}</span>
                </span>
              </div>
              <AddToBag key={"bar-" + (picked ?? "plain")} itemKey={itemKey} price={price} stock={stock} compact />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
