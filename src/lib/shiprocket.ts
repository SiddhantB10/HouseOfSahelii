// Shiprocket through its REST API. Written from Shiprocket's API docs; test with one real order
// before relying on it.
import { site } from "./config";
import type { Order } from "./types";

const BASE = "https://apiv2.shiprocket.in/v1/external";

// Shiprocket tokens last 10 days. Keep one for a day so customer-facing checks stay fast.
let cached: { token: string; until: number } | null = null;

async function token(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_PASSWORD,
    }),
  });
  if (!res.ok) throw new Error(`Shiprocket login failed (${res.status})`);
  const data = (await res.json()) as { token?: string };
  if (!data.token) throw new Error("Shiprocket login returned no token");
  cached = { token: data.token, until: Date.now() + 24 * 60 * 60 * 1000 };
  return data.token;
}

export async function createShipment(
  order: Order,
): Promise<{ orderId: string; shipmentId: string; awb: string | null }> {
  const [first, ...rest] = order.name.trim().split(/\s+/);
  const weightKg = Math.max(
    0.05,
    order.items.reduce((sum, i) => sum + i.weight_grams * i.qty, 0) / 1000,
  );
  const d = new Date(order.created_at);
  const pad = (n: number) => String(n).padStart(2, "0");
  const orderDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const res = await fetch(`${BASE}/orders/create/adhoc`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      order_id: order.order_number,
      order_date: orderDate,
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION ?? "Primary",
      billing_customer_name: first,
      billing_last_name: rest.join(" "),
      billing_address: order.address.line1,
      billing_address_2: order.address.line2,
      billing_city: order.address.city,
      billing_pincode: order.address.pincode,
      billing_state: order.address.state,
      billing_country: "India",
      billing_email: order.email,
      billing_phone: order.phone,
      shipping_is_billing: true,
      order_items: order.items.map((i) => ({
        name: i.name,
        sku: i.sku,
        units: i.qty,
        selling_price: i.price,
      })),
      payment_method: order.payment_method === "cod" ? "COD" : "Prepaid",
      // Shiprocket works out what the courier collects on COD as
      // sub_total + shipping_charges - total_discount, which equals order.total.
      sub_total: order.subtotal,
      shipping_charges: order.shipping,
      total_discount: order.discount,
      length: site.box.length,
      breadth: site.box.breadth,
      height: site.box.height,
      weight: Number(weightKg.toFixed(2)),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    order_id?: number | string;
    shipment_id?: number | string;
    awb_code?: string;
    message?: string;
  };
  if (!res.ok || !data.order_id) {
    throw new Error(`Shiprocket order failed (${res.status}): ${data.message ?? "unknown error"}`);
  }
  return {
    orderId: String(data.order_id),
    shipmentId: String(data.shipment_id ?? ""),
    awb: data.awb_code ? String(data.awb_code) : null,
  };
}

/**
 * Can couriers deliver to this PIN code, and how soon? Needs SHIPROCKET_PICKUP_PINCODE.
 * Returns null when Shiprocket cannot answer (not set up, or an error).
 */
export async function serviceability(
  pincode: string,
  weightGrams: number,
): Promise<{ deliverable: boolean; cod: boolean; days: number | null } | null> {
  const pickup = process.env.SHIPROCKET_PICKUP_PINCODE;
  if (!pickup || !process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) return null;
  try {
    const url = new URL(`${BASE}/courier/serviceability/`);
    url.searchParams.set("pickup_postcode", pickup);
    url.searchParams.set("delivery_postcode", pincode);
    url.searchParams.set("weight", String(Math.max(0.05, weightGrams / 1000)));
    url.searchParams.set("cod", "1");
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${await token()}` },
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 404) return { deliverable: false, cod: false, days: null };
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: { available_courier_companies?: Array<{ cod?: number; estimated_delivery_days?: string | number }> };
    };
    const list = data.data?.available_courier_companies ?? [];
    if (list.length === 0) return { deliverable: false, cod: false, days: null };
    const days = list
      .map((c) => Number(c.estimated_delivery_days))
      .filter((n) => Number.isFinite(n) && n > 0);
    return { deliverable: true, cod: list.some((c) => c.cod === 1), days: days.length ? Math.min(...days) : null };
  } catch {
    return null;
  }
}
