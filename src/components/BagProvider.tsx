"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BAG_ADD_EVENT } from "./Motion";

type Items = Record<string, number>;
type Bag = {
  items: Items;
  count: number;
  ready: boolean;
  setQty: (slug: string, qty: number) => void;
  clear: () => void;
};

const KEY = "hos-bag";
const BagContext = createContext<Bag>({
  items: {},
  count: 0,
  ready: false,
  setQty: () => {},
  clear: () => {},
});

export function useBag(): Bag {
  return useContext(BagContext);
}

function load(): Items {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as unknown;
    if (!raw || typeof raw !== "object") return {};
    const out: Items = {};
    for (const [slug, qty] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof qty === "number" && Number.isInteger(qty) && qty > 0 && qty <= 20) out[slug] = qty;
    }
    return out;
  } catch {
    return {};
  }
}

export default function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Items>({});
  const [ready, setReady] = useState(false);

  // A change made in another tab of the shop is picked up here too, so no tab overwrites another
  const fromOtherTab = useRef(false);
  useEffect(() => {
    setItems(load());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return;
      fromOtherTab.current = true;
      setItems(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // Storage can be blocked (private windows). The bag then lasts for this visit only.
    }
  }, [items, ready]);

  const setQty = useCallback((slug: string, qty: number) => {
    setItems((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[slug];
      else next[slug] = Math.min(20, Math.floor(qty));
      return next;
    });
  }, []);

  const clear = useCallback(() => setItems({}), []);

  // Tell the page when something was added (the nav counter and the "Added" note react to it).
  const lastCount = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const count = Object.values(items).reduce((sum, n) => sum + n, 0);
    const synced = fromOtherTab.current;
    fromOtherTab.current = false;
    // Only an add made in this tab announces itself
    if (!synced && lastCount.current !== null && count > lastCount.current) {
      window.dispatchEvent(new CustomEvent(BAG_ADD_EVENT, { detail: { qty: count } }));
    }
    lastCount.current = count;
  }, [items, ready]);

  const value = useMemo<Bag>(
    () => ({
      items,
      ready,
      setQty,
      clear,
      count: Object.values(items).reduce((sum, n) => sum + n, 0),
    }),
    [items, ready, setQty, clear],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}
