import { NextResponse } from "next/server";
import { adminOnly, bad } from "@/lib/admin-guard";
import { computeStats } from "@/lib/stats";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ORDER_STATUSES, type Order, type Product } from "@/lib/types";

export async function GET() {
  const stop = await adminOnly();
  if (stop) return stop;
  const db = supabaseAdmin();
  const since = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
  try {
    const [orders, products, messages, reviews, ...counts] = await Promise.all([
      db.from("orders").select("*").gte("created_at", since).limit(5000),
      db.from("products").select("*").eq("active", true).limit(2000),
      db.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false),
      db.from("reviews").select("id", { count: "exact", head: true }).eq("approved", false),
      ...ORDER_STATUSES.map((s) => db.from("orders").select("id", { count: "exact", head: true }).eq("status", s)),
    ]);
    const failed = [orders, products, messages, reviews, ...counts].find((r) => r.error);
    if (failed?.error) throw new Error(failed.error.message);
    const byStatus: Record<string, number> = {};
    ORDER_STATUSES.forEach((s, i) => (byStatus[s] = counts[i].count ?? 0));
    return NextResponse.json({
      stats: computeStats({
        recentOrders: (orders.data ?? []) as Order[],
        products: (products.data ?? []) as Product[],
        byStatus,
        newMessages: messages.count ?? 0,
        pendingReviews: reviews.count ?? 0,
      }),
    });
  } catch (err) {
    console.error("Stats failed", err);
    return bad("Could not load the dashboard.", 500);
  }
}
