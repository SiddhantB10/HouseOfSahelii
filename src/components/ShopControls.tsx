"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PRICES, SORTS } from "@/lib/refine";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/**
 * One line above the products: Sort by on the left, Filters on the right. Each opens a small
 * glass menu; a choice applies at once through the page address, so the server does the work
 * and a filtered page can be shared.
 */
export default function ShopControls() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState<"sort" | "filter" | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const sort = params.get("sort") ?? "";
  const price = params.get("price") ?? "";
  const inStock = params.get("stock") === "1";
  const activeFilters = (price ? 1 : 0) + (inStock ? 1 : 0);
  const sortLabel = SORTS.find((s) => s.value === sort)?.label ?? "Featured";

  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Close on a tap outside or Escape; focus goes back to the button that opened it
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      root.current?.querySelector<HTMLButtonElement>(`[data-for="${open}"]`)?.focus();
      setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const tick = (
    <svg className="refine-tick" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}>
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );

  return (
    <div ref={root} className="refine">
      <div className="refine-slot">
        <button
          type="button"
          className="refine-btn glass"
          data-for="sort"
          aria-haspopup="true"
          aria-expanded={open === "sort"}
          onClick={() => setOpen((v) => (v === "sort" ? null : "sort"))}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}>
            <path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3" />
          </svg>
          <span>
            Sort<span className="refine-value">: {sortLabel}</span>
          </span>
        </button>
        <div className="refine-menu glass" data-open={open === "sort" ? "" : undefined} inert={open !== "sort"} role="group" aria-label="Sort by">
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              className="refine-option"
              aria-pressed={sort === s.value}
              onClick={() => {
                go({ sort: s.value });
                setOpen(null);
              }}
            >
              <span>{s.label}</span>
              {sort === s.value ? tick : null}
            </button>
          ))}
        </div>
      </div>

      <div className="refine-slot right">
        <button
          type="button"
          className="refine-btn glass"
          data-for="filter"
          aria-haspopup="true"
          aria-expanded={open === "filter"}
          onClick={() => setOpen((v) => (v === "filter" ? null : "filter"))}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}>
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          <span>Filters</span>
          {activeFilters ? <span className="refine-badge" aria-label={`${activeFilters} active`}>{activeFilters}</span> : null}
        </button>
        <div className="refine-menu glass" data-open={open === "filter" ? "" : undefined} inert={open !== "filter"} role="group" aria-label="Filters">
          <p className="refine-heading">Price</p>
          {PRICES.map((p) => (
            <button key={p.value} type="button" className="refine-option" aria-pressed={price === p.value} onClick={() => go({ price: p.value })}>
              <span>{p.label}</span>
              {price === p.value ? tick : null}
            </button>
          ))}
          <p className="refine-heading">Availability</p>
          <button type="button" className="refine-option" aria-pressed={inStock} onClick={() => go({ stock: inStock ? "" : "1" })}>
            <span>In stock only</span>
            <span className="refine-switch" aria-hidden="true" data-on={inStock ? "" : undefined} />
          </button>
          {activeFilters ? (
            <button
              type="button"
              className="refine-clear"
              onClick={() => {
                go({ price: "", stock: "" });
                setOpen(null);
              }}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
