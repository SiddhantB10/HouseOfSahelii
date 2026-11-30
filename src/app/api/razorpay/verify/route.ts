import { NextResponse } from "next/server";
import { hmacSha256Hex, safeEqual } from "@/lib/crypto";
import { afterPayment } from "@/lib/after-payment";
import { liveCheckout } from "@/lib/env";
import { getOrder, isUuid } from "@/lib/orders";
import { supabaseAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Called by the checkout page right after Razorpay reports a successful payment.
export async function POST(request: Request) {
  if (!liveCheckout) return bad("Payments are not set up.", 503);
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request.");
  }
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = b;
  if (
    !isUuid(orderId) ||
    typeof razorpay_order_id !== "string" ||
    typeof razorpay_payment_id !== "string" ||
    typeof razorpay_signature !== "string"
  ) {
    return bad("Invalid request.");
  }

  // Razorpay signs "order_id|payment_id" with our secret key. If it matches, the payment is real.
  const expected = await hmacSha256Hex(
    process.env.RAZORPAY_KEY_SECRET as string,
    `${razorpay_order_id}|${razorpay_payment_id}`,
  );
  if (!safeEqual(expected, razorpay_signature)) return bad("Payment could not be verified.");

  try {
    const order = await getOrder(orderId);
    if (!order || order.razorpay_order_id !== razorpay_order_id) return bad("Order not found.", 404);

    const { data, error } = await supabaseAdmin().rpc("mark_order_paid", {
      p_razorpay_order_id: razorpay_order_id,
      p_payment_id: razorpay_payment_id,
    });
    if (error) throw new Error(error.message);
    const row = (data as Array<{ order_id: string; newly_paid: boolean }> | null)?.[0];
    if (row?.newly_paid) await afterPayment(orderId);
    return NextResponse.json({ ok: true, orderId });
  } catch (err) {
    console.error("Payment verify failed", err);
    return bad("Your payment went through, but we could not update the order. Please contact us.", 500);
  }
}
