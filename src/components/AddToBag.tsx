"use client";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { inr } from "@/lib/config";
import { useBag } from "./BagProvider";

/**
 * The morphing "Add to bag" button, wired to the real bag. `compact` is the small version
 * for product cards: a short label, and only − qty + once added (no "View bag").
 */
export default function AddToBag({
  itemKey,
  price,
  stock,
  compact = false,
}: {
  itemKey: string;
  price: number;
  stock: number;
  compact?: boolean;
}) {
  const { items, setQty } = useBag();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [dir, setDir] = useState(1);
  const [animated, setAnimated] = useState(false);

  const qty = items[itemKey] ?? 0;
  const state = qty > 0 ? "open" : "idle";
  const max = Math.min(stock, 20);

  // The button's width follows whichever view is showing.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const size = () => {
      const view = el.querySelector<HTMLElement>(`[data-view="${state}"]`);
      if (view) el.style.width = view.offsetWidth + "px";
    };
    size();
    void document.fonts?.ready.then(size);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, [state, qty]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (stock <= 0) return <span className="soldout">Sold out</span>;

  const change = (next: number, direction: number) => {
    setDir(direction);
    setQty(itemKey, Math.max(0, Math.min(max, next)));
  };
  const roll = dir > 0 ? "atb-up" : "atb-down";

  return (
    <div ref={root} className={"atb" + (compact ? " atb-compact" : "") + (animated ? " atb-ready" : "")} data-state={state}>
      <button type="button" className="atb-view atb-add atb-shadow" data-view="idle" onClick={() => change(1, 1)}>
        <span className="atb-bag">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8h14l-1 12H6L5 8z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
        </span>
        <span>{compact ? "Add" : "Add to bag"}</span>
      </button>
      <div className="atb-view" data-view="open">
        <button type="button" className="atb-round atb-shadow" aria-label="Remove one" onClick={() => change(qty - 1, -1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
        <span className="atb-qty" aria-live="polite" aria-label="Quantity">
          <span key={qty} className={roll}>
            {Math.max(qty, 1)}
          </span>
        </span>
        <button type="button" className="atb-round atb-shadow" aria-label="Add one" disabled={qty >= max} onClick={() => change(qty + 1, 1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </button>
        {compact ? null : (
          <button type="button" className="atb-checkout atb-shadow" onClick={() => router.push("/bag")}>
            View bag{" "}
            <span key={qty} className={"atb-total " + roll}>
              {inr(Math.max(qty, 1) * price)}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
