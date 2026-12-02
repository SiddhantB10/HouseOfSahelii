import { NextResponse } from "next/server";
import { afterPayment } from "@/lib/after-payment";
import { hasSupabase } from "@/lib/config";
import { liveCheckout } from "@/lib/env";
import { newOrderNumber, parseCustomer } from "@/lib/orders";
import { quoteBag } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { createRazorpayOrder } from "@/lib/razorpay";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const limited = rateLimit(request, "checkout", 10, 60);
  if (limited) return limited;

  let body: { items?: unknown; customer?: unknown; coupon?: unknown; saveAddress?: unknown; payment?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return bad("Invalid request.");
  }

  // 1. Price the bag on the server.
  const quote = await quoteBag(body.items, body.coupon, body.payment);
  if ("error" in quote) return bad(quote.error, quote.status);
  if (quote.couponError) return bad(quote.couponError);

  // 2. Who is buying.
  const customer = parseCustomer(body.customer);
  if (typeof customer === "string") return bad(customer);

  // Orders need an account: a signed-out visitor is asked to sign in first
  if (hasSupabase && !(await currentUser())) return bad("Please sign in to place your order.", 401);

  const orderNumber = newOrderNumber();
  const cod = quote.paymentMethod === "cod";

  // Demo mode: nothing is saved and no money moves.
  if (!liveCheckout) {
    return NextResponse.json({ demo: true, orderNumber, total: quote.total, cod });
  }

  // 3. Save the order as "pending".
  const admin = supabaseAdmin();
  let orderId: string;
  try {
    const user = await currentUser();
    const { data: order, error } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        items: quote.items,
        subtotal: quote.subtotal,
        discount: quote.discount,
        coupon_code: quote.couponCode,
        shipping: quote.shipping,
        cod_fee: quote.codFee,
        payment_method: quote.paymentMethod,
        total: quote.total,
      })
      .select("id")
      .single();
    if (error || !order) throw new Error(error?.message ?? "insert failed");
    orderId = order.id as string;

    // Save the address to the customer's account if they asked to.
    if (user && body.saveAddress === true) {
      const a = customer.address;
      const { data: existing } = await admin
        .from("addresses")
        .select("id, line1, pincode")
        .eq("user_id", user.id);
      const list = (existing ?? []) as Array<{ line1: string; pincode: string }>;
      const same = list.some((x) => x.line1.toLowerCase() === a.line1.toLowerCase() && x.pincode === a.pincode);
      if (!same) {
        await admin.from("addresses").insert({
          user_id: user.id,
          label: list.length === 0 ? "Home" : "Address " + (list.length + 1),
          name: customer.name,
          phone: customer.phone,
          ...a,
          is_default: list.length === 0,
        });
      }
    }
  } catch (err) {
    console.error("Checkout failed", err);
    return bad("We could not place your order. Please try again in a minute.", 500);
  }

  // 4a. Cash on delivery: take the stock now (all or nothing) and confirm.
  if (cod) {
    const { error } = await admin.rpc("confirm_cod_order", { p_order_id: orderId });
    if (error) {
      await admin.from("orders").update({ status: "cancelled" }).eq("id", orderId);
      if (error.message.includes("OUT_OF_STOCK")) {
        return bad("Sorry, something in your bag just sold out. Please review your bag.", 409);
      }
      console.error("COD confirm failed", error);
      return bad("We could not place your order. Please try again in a minute.", 500);
    }
    await afterPayment(orderId);
    return NextResponse.json({ demo: false, cod: true, orderId, orderNumber });
  }

  // 4b. Online payment: open a Razorpay order for the same amount.
  try {
    const rzp = await createRazorpayOrder({ amountRupees: quote.total, receipt: orderNumber });
    const { error: linkError } = await admin.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", orderId);
    if (linkError) throw new Error(linkError.message);

    return NextResponse.json({
      demo: false,
      cod: false,
      orderId,
      orderNumber,
      razorpayOrderId: rzp.id,
      amount: rzp.amount,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Razorpay order failed", err);
    return bad("We could not start your payment. Please try again in a minute.", 500);
  }
}
