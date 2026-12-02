"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { hasSupabase } from "@/lib/config";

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

// The Supabase client is large; load it only when the store is connected, after the page.
let client: Promise<SupabaseClient> | null = null;
function supabase(): Promise<SupabaseClient> {
  client ??= import("@/lib/supabase/browser").then((m) => m.supabaseBrowser());
  return client;
}

/**
 * Saved items. Guests keep them in this browser; signed-in customers also keep them
 * in their account, so they follow them to other devices.
 */
export default function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const userId = useRef<string | null>(null);
  const current = useRef<string[]>([]);
  current.current = slugs;

  useEffect(() => {
    const local = loadLocal();
    setSlugs(local);
    setReady(true);
    if (!hasSupabase) return;
    void (async () => {
      const sb = await supabase();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      userId.current = data.user.id;
      const { data: rows } = await sb.from("wishlist_items").select("product_slug");
      const remote = (rows ?? []).map((r: { product_slug: string }) => r.product_slug);
      const missing = local.filter((s) => !remote.includes(s));
      if (missing.length) {
        await sb
          .from("wishlist_items")
          .upsert(missing.map((s) => ({ user_id: data.user.id, product_slug: s })), { ignoreDuplicates: true });
      }
      setSlugs(Array.from(new Set([...remote, ...local])));
    })();
  }, []);

  // A heart tapped in another tab of the shop shows up here too, so no tab overwrites another
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) setSlugs(loadLocal());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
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
    const on = !current.current.includes(slug);
    // Saved to the account once per tap (outside the state update, which React may run twice)
    const uid = userId.current;
    if (uid && hasSupabase) {
      void supabase().then((sb) => {
        const table = sb.from("wishlist_items");
        return on
          ? table.upsert({ user_id: uid, product_slug: slug }, { ignoreDuplicates: true })
          : table.delete().eq("user_id", uid).eq("product_slug", slug);
      });
    }
    setSlugs((prev) => (on ? [slug, ...prev.filter((s) => s !== slug)] : prev.filter((s) => s !== slug)));
  }, []);

  const value = useMemo<Wishlist>(
    () => ({ slugs, ready, toggle, has: (slug: string) => slugs.includes(slug) }),
    [slugs, ready, toggle],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
