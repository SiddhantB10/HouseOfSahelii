import { hasSupabase } from "./config";
import { hasSupabaseAdmin } from "./env";
import { supabaseAdmin, supabasePublic } from "./supabase/server";
import type { Review } from "./types";

const PAID = ["paid", "packed", "shipped", "delivered"];

/** Approved reviews for one product, newest first. */
export async function getReviews(slug: string): Promise<Review[]> {
  if (!hasSupabase) return [];
  const { data, error } = await supabasePublic()
    .from("reviews")
    .select("id, product_slug, name, rating, body, approved, created_at")
    .eq("product_slug", slug)
    .eq("approved", true)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    console.error("Could not load reviews", error.message);
    return [];
  }
  return (data ?? []) as Review[];
}

/** The customer's paid order that included this product, if any. */
export async function purchaseFor(userId: string, slug: string): Promise<{ orderId: string; name: string } | null> {
  if (!hasSupabaseAdmin) return null;
  const { data } = await supabaseAdmin()
    .from("orders")
    .select("id, name, items")
    .eq("user_id", userId)
    .in("status", PAID)
    .order("created_at", { ascending: false })
    .limit(100);
  const hit = ((data ?? []) as Array<{ id: string; name: string; items: Array<{ slug: string }> }>).find((o) =>
    o.items.some((i) => i.slug === slug),
  );
  return hit ? { orderId: hit.id, name: hit.name } : null;
}

export async function hasReviewed(userId: string, slug: string): Promise<boolean> {
  if (!hasSupabaseAdmin) return false;
  const { data } = await supabaseAdmin()
    .from("reviews")
    .select("id")
    .eq("user_id", userId)
    .eq("product_slug", slug)
    .maybeSingle();
  return Boolean(data);
}

/** "Priya Sharma" -> "Priya S." */
export function shortName(full: string): string {
  const [first, ...rest] = full.trim().split(/\s+/);
  const last = rest.pop();
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first || "Customer";
}
