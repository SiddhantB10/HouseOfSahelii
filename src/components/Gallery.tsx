"use client";
import { useRef, useState } from "react";
import type { Product } from "@/lib/types";
import ProductArt, { artVariant } from "./ProductArt";

/** Main product photo with clickable thumbnails. Swipe on phones. Falls back to the artwork. */
export default function Gallery({ product }: { product: Product }) {
  const images = product.images;
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const go = (i: number) => setIndex((i + images.length) % images.length);

  return (
    <div className="gallery">
      <div
        className={"product-art art-" + artVariant(product.slug)}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || images.length < 2) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        <div className="art">
          <ProductArt product={product} image={images[index]} />
        </div>
        {images.length > 1 ? (
          <>
            <button type="button" className="gal-nav prev glass" aria-label="Previous photo" onClick={() => go(index - 1)}>
              ‹
            </button>
            <button type="button" className="gal-nav next glass" aria-label="Next photo" onClick={() => go(index + 1)}>
              ›
            </button>
            <span className="gal-count glass" aria-live="polite">
              {index + 1} / {images.length}
            </span>
          </>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="thumbs" role="list">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              role="listitem"
              className="thumb"
              aria-label={`Photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => setIndex(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
