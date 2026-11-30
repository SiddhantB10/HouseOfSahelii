import { NextResponse } from "next/server";
import { adminOnly, bad, readJson } from "@/lib/admin-guard";
import { sendShippedEmail } from "@/lib/emails";
import { getOrder, isUuid } from "@/lib/orders";
import { supabaseAdmin } from "@/lib/supabase/server";
import { statusChangeProblem } from "@/lib/order-status";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

// List orders, newest first. ?q= searches order number, name, email and phone; ?status= filters.
export async function GET(request: Request) {
  const stop = await adminOnly();
  if (stop) return stop;
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").replace(/[^\p{L}\p{N}@.+ -]/gu, " ").trim().slice(0, 60);
  const status = params.get("status") ?? "";

  let query = supabaseAdmin().from("orders").select("*");
  if (ORDER_STATUSES.includes(status as OrderStatus)) query = query.eq("status", status);
  if (q) query = query.or(`order_number.ilike.%${q}%,name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(200);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ orders: data });
}

// Change an order's status (and optionally its tracking number).
// Cancelling a paid order puts its stock back. Moves that make no sense are refused.
export async function PATCH(request: Request) {
  const stop = await adminOnly();
  if (stop) return stop;
  const b = await readJson(request);
  if (!b || !isUuid(b.id) || typeof b.status !== "string" || !ORDER_STATUSES.includes(b.status as OrderStatus)) {
    return bad("Invalid request.");
  }
  const before = await getOrder(b.id);
  if (!before) return bad("Order not found.", 404);
  const next = b.status as OrderStatus;
  const why = statusChangeProblem(before.status, next);
  if (why) return bad(why);

  const awb = typeof b.awb === "string" ? b.awb.trim().slice(0, 40) : "";
  const { error } = await supabaseAdmin().rpc("set_order_status", { p_order_id: b.id, p_status: next, p_awb: awb });
  if (error) return bad(error.message, 500);

  const after = await getOrder(b.id);
  if (after && after.status === "shipped" && before.status !== "shipped") await sendShippedEmail(after);
  return NextResponse.json({ order: after });
}
