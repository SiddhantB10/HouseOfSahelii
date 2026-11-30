"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { hasSupabase } from "@/lib/config";
import { supabaseBrowser } from "@/lib/supabase/browser";

type Wishlist = { slugs: string[]; has: (slug: string) => boolean; toggle: (slug: string) => void; ready: boolean };

const KEY = "hos-wishlist";
const Ctx = createContext<Wishlist>({ slugs: [], has: () => false, toggle: () => {}, ready: false });

export function useWishlist(): Wishlist {
  return useContext(Ctx);
}

function loadLocal(): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((s): s is string => typeof s === "string" && /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 200) : [];
  } catch {
    return [];
  }
}

/**
 * Saved items. Guests keep them in this browser; signed-in customers also keep them
 * in their account, so they follow them to other devices.
 */
export default function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const userId = useRef<string | null>(null);

  useEffect(() => {
    const local = loadLocal();
    setSlugs(local);
    setReady(true);
    if (!hasSupabase) return;
    const supabase = supabaseBrowser();
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      userId.current = data.user.id;
      const { data: rows } = await supabase.from("wishlist_items").select("product_slug");
      const remote = (rows ?? []).map((r: { product_slug: string }) => r.product_slug);
      const missing = local.filter((s) => !remote.includes(s));
      if (missing.length) {
        await supabase
          .from("wishlist_items")
          .upsert(missing.map((s) => ({ user_id: data.user.id, product_slug: s })), { ignoreDuplicates: true });
      }
      setSlugs(Array.from(new Set([...remote, ...local])));
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(slugs));
    } catch {
      // Storage blocked: the list lasts for this visit only.
    }
  }, [slugs, ready]);

  const toggle = useCallback((slug: string) => {
    setSlugs((prev) => {
      const on = !prev.includes(slug);
      const uid = userId.current;
      if (uid && hasSupabase) {
        const table = supabaseBrowser().from("wishlist_items");
        void (on
          ? table.upsert({ user_id: uid, product_slug: slug }, { ignoreDuplicates: true })
          : table.delete().eq("user_id", uid).eq("product_slug", slug));
      }
      return on ? [slug, ...prev] : prev.filter((s) => s !== slug);
    });
  }, []);

  const value = useMemo<Wishlist>(
    () => ({ slugs, ready, toggle, has: (slug: string) => slugs.includes(slug) }),
    [slugs, ready, toggle],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
