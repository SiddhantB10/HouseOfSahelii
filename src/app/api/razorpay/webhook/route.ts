import { NextResponse } from "next/server";
import { hmacSha256Hex, safeEqual } from "@/lib/crypto";
import { afterPayment } from "@/lib/after-payment";
import { hasSupabaseAdmin } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";

// Safety net: Razorpay calls this even if the customer closes the tab before the site hears back.
// In the Razorpay dashboard add a webhook to https://YOUR-DOMAIN/api/razorpay/webhook
// with the events "payment.captured" and "order.paid", and the same secret as RAZORPAY_WEBHOOK_SECRET.
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !hasSupabaseAdmin) return NextResponse.json({ error: "Not set up" }, { status: 503 });

  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!safeEqual(await hmacSha256Hex(secret, raw), signature)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw) as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
    };
    const payment = event.payload?.payment?.entity;
    if (
      (event.event === "payment.captured" || event.event === "order.paid") &&
      payment?.id &&
      payment.order_id
    ) {
      const { data, error } = await supabaseAdmin().rpc("mark_order_paid", {
        p_razorpay_order_id: payment.order_id,
        p_payment_id: payment.id,
      });
      if (error) throw new Error(error.message);
      const row = (data as Array<{ order_id: string; newly_paid: boolean }> | null)?.[0];
      if (row?.newly_paid) await afterPayment(row.order_id);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Razorpay webhook failed", err);
    // A 500 makes Razorpay retry later.
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
