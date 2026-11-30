import { shippingFor } from "./config";
import { applyCoupon, cleanCode, findCoupon } from "./coupons";
import { getProductsBySlugs } from "./products";
import type { OrderItem } from "./types";

export type Quote = {
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  couponError: string | null;
  shipping: number;
  total: number;
};

/**
 * Prices a bag on the server. Prices, stock and discounts always come from here,
 * never from the browser. Returns an error message instead when the bag is not valid.
 */
export async function quoteBag(rawItems: unknown, rawCoupon: unknown): Promise<Quote | { error: string; status: number }> {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
    return { error: "Your bag is empty.", status: 400 };
  }
  const wanted = new Map<string, number>();
  for (const raw of rawItems as Array<{ slug?: unknown; qty?: unknown }>) {
    if (typeof raw?.slug !== "string" || !Number.isInteger(raw.qty)) return { error: "Invalid bag.", status: 400 };
    const qty = raw.qty as number;
    if (qty < 1 || qty > 20) return { error: "Invalid quantity.", status: 400 };
    wanted.set(raw.slug, qty);
  }
  const products = await getProductsBySlugs([...wanted.keys()]);
  if (products.length !== wanted.size) {
    return { error: "Something in your bag is no longer available. Please review your bag.", status: 409 };
  }
  const items: OrderItem[] = [];
  for (const p of products) {
    const qty = wanted.get(p.slug) as number;
    if (p.stock < qty) return { error: `Only ${p.stock} of "${p.name}" left. Please update your bag.`, status: 409 };
    items.push({
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      price: p.price,
      qty,
      weight_grams: p.weight_grams,
      gst_rate: Number(p.gst_rate),
      hsn: p.hsn,
    });
  }
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  let discount = 0;
  let couponCode: string | null = null;
  let couponError: string | null = null;
  const code = cleanCode(rawCoupon);
  if (code) {
    const result = applyCoupon(await findCoupon(code), subtotal);
    if ("error" in result) couponError = result.error;
    else {
      discount = result.discount;
      couponCode = code;
    }
  }

  const shipping = shippingFor(subtotal - discount);
  return { items, subtotal, discount, couponCode, couponError, shipping, total: subtotal - discount + shipping };
}
