import { hasSupabaseAdmin } from "./env";
import { supabaseAdmin } from "./supabase/server";
import type { Coupon } from "./types";

/** Demo-mode coupon, so the coupon box can be tried before the database is connected. */
const demoCoupon: Coupon = {
  code: "WELCOME10",
  kind: "percent",
  value: 10,
  min_subtotal: 499,
  max_discount: 300,
  max_uses: null,
  used_count: 0,
  starts_at: null,
  ends_at: null,
  active: true,
};

export function cleanCode(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30) : "";
}

export async function findCoupon(code: string): Promise<Coupon | null> {
  if (!code) return null;
  if (!hasSupabaseAdmin) return code === demoCoupon.code ? demoCoupon : null;
  const { data, error } = await supabaseAdmin().from("coupons").select("*").eq("code", code).maybeSingle();
  if (error) throw new Error("Could not check coupon: " + error.message);
  return (data as Coupon | null) ?? null;
}

/** Works out the discount in rupees, or says why the coupon cannot be used. */
export function applyCoupon(coupon: Coupon | null, subtotal: number): { discount: number } | { error: string } {
  if (!coupon || !coupon.active) return { error: "That coupon code is not valid." };
  const now = Date.now();
  if (coupon.starts_at && Date.parse(coupon.starts_at) > now) return { error: "That coupon is not active yet." };
  if (coupon.ends_at && Date.parse(coupon.ends_at) < now) return { error: "That coupon has expired." };
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return { error: "That coupon has been fully used." };
  }
  if (subtotal < coupon.min_subtotal) {
    return { error: `Add ₹${(coupon.min_subtotal - subtotal).toLocaleString("en-IN")} more to use ${coupon.code}.` };
  }
  let discount =
    coupon.kind === "percent" ? Math.floor((subtotal * Math.min(coupon.value, 90)) / 100) : coupon.value;
  if (coupon.kind === "percent" && coupon.max_discount) discount = Math.min(discount, coupon.max_discount);
  discount = Math.max(0, Math.min(discount, subtotal - 1)); // never free: Razorpay needs at least ₹1
  return { discount };
}
