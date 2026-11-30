// Shiprocket through its REST API. Written from Shiprocket's API docs; test with one real order
// before relying on it.
import { site } from "./config";
import type { Order } from "./types";

const BASE = "https://apiv2.shiprocket.in/v1/external";

async function token(): Promise<string> {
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
      payment_method: "Prepaid",
      sub_total: order.subtotal,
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
