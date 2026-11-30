import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

// Order lookup by order number + the email or phone used at checkout (works for guests too).
export async function POST(request: Request) {
  const limited = rateLimit(request, "track", 8, 300);
  if (limited) return limited;
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const number = typeof b.number === "string" ? b.number.trim().toUpperCase().slice(0, 30) : "";
  const contact = typeof b.contact === "string" ? b.contact.trim().toLowerCase().slice(0, 120) : "";
  if (!/^HOS-[0-9]{6}-[A-Z0-9]{4}$/.test(number) || contact.length < 5) {
    return NextResponse.json(
      { error: "Enter your order number (like HOS-261114-7K3Q) and the email or phone you ordered with." },
      { status: 400 },
    );
  }
  if (!hasSupabaseAdmin) {
    return NextResponse.json({ error: "Order tracking works once the store is live. (Demo mode)" }, { status: 503 });
  }

  const { data } = await supabaseAdmin().from("orders").select("*").eq("order_number", number).maybeSingle();
  const order = data as Order | null;
  const phone = contact.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  const matches = order && (order.email.toLowerCase() === contact || order.phone === phone);
  if (!matches) {
    // Same answer whether the order exists or not, so order numbers cannot be guessed.
    return NextResponse.json({ error: "We could not find an order with those details." }, { status: 404 });
  }
  return NextResponse.json({
    order: {
      order_number: order.order_number,
      status: order.status,
      created_at: order.created_at,
      total: order.total,
      awb: order.awb,
      payment_method: order.payment_method,
      items: order.items.map((i) => ({ name: i.name, qty: i.qty })),
      city: order.address.city,
    },
  });
}
