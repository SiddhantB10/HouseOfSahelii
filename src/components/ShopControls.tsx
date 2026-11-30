"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PRICES, SORTS } from "@/lib/refine";

/** Sort and filter bar. Changes the page address, so the server does the filtering. */
export default function ShopControls({ count }: { count: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = params.get("price") || params.get("stock");

  return (
    <div className="controls glass" role="group" aria-label="Sort and filter">
      <span className="controls-count">
        {count === 1 ? "1 piece" : `${count} pieces`}
      </span>
      <label className="control">
        <span className="sr-only">Price</span>
        <select value={params.get("price") ?? ""} onChange={(e) => set("price", e.target.value)}>
          {PRICES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label className="control check-control">
        <input type="checkbox" checked={params.get("stock") === "1"} onChange={(e) => set("stock", e.target.checked ? "1" : "")} />
        In stock
      </label>
      <label className="control">
        <span className="sr-only">Sort by</span>
        <select value={params.get("sort") ?? ""} onChange={(e) => set("sort", e.target.value)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      {filtered ? (
        <button
          type="button"
          className="link"
          onClick={() => {
            const next = new URLSearchParams(params.toString());
            next.delete("price");
            next.delete("stock");
            const qs = next.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
          }}
        >
          Clear filters
        </button>
      ) : null}
    </div>
  );
}
