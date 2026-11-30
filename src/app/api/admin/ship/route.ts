import { NextResponse } from "next/server";
import { hasShiprocket, hasSupabaseAdmin } from "@/lib/env";
import { getOrder, isUuid } from "@/lib/orders";
import { createShipment } from "@/lib/shiprocket";
import { currentAdmin, supabaseAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Sends a paid order to Shiprocket and marks it "packed".
export async function POST(request: Request) {
  if (!hasSupabaseAdmin) return bad("Supabase is not set up.", 503);
  if (!(await currentAdmin())) return bad("Admins only.", 401);
  if (!hasShiprocket) return bad("Shiprocket is not set up. Add its details to .env.local.", 503);

  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request.");
  }
  if (!isUuid(b.id)) return bad("Invalid request.");
  const order = await getOrder(b.id);
  if (!order) return bad("Order not found.", 404);
  if (order.status !== "paid") return bad("Only paid orders can be sent to Shiprocket.");
  if (order.shiprocket_order_id) return bad("This order is already in Shiprocket.", 409);

  try {
    const shipment = await createShipment(order);
    const { error } = await supabaseAdmin()
      .from("orders")
      .update({
        status: "packed",
        shiprocket_order_id: shipment.orderId,
        shiprocket_shipment_id: shipment.shipmentId,
        awb: shipment.awb,
      })
      .eq("id", order.id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ order: await getOrder(order.id) });
  } catch (err) {
    console.error("Shiprocket failed", err);
    return bad(err instanceof Error ? err.message : "Shiprocket failed.", 502);
  }
}
