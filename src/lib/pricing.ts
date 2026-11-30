import { codAllowed, shippingFor, site } from "./config";
import { applyCoupon, cleanCode, findCoupon } from "./coupons";
import { findVariant, hasVariants, lineName, linePrice, lineStock } from "./lines";
import { getProductsBySlugs } from "./products";
import type { OrderItem, PaymentMethod } from "./types";

export type Quote = {
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  couponError: string | null;
  /** Delivery charge, including the COD fee when paying on delivery. */
  shipping: number;
  codFee: number;
  codAvailable: boolean;
  paymentMethod: PaymentMethod;
  total: number;
};

/**
 * Prices a bag on the server. Prices, stock and discounts always come from here,
 * never from the browser. Returns an error message instead when the bag is not valid.
 */
export async function quoteBag(
  rawItems: unknown,
  rawCoupon: unknown,
  rawPayment: unknown = "prepaid",
): Promise<Quote | { error: string; status: number }> {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
    return { error: "Your bag is empty.", status: 400 };
  }
  const paymentMethod: PaymentMethod = rawPayment === "cod" ? "cod" : "prepaid";

  const wanted: Array<{ slug: string; variant: string | null; qty: number }> = [];
  for (const raw of rawItems as Array<{ slug?: unknown; variant?: unknown; qty?: unknown }>) {
    if (typeof raw?.slug !== "string" || !Number.isInteger(raw.qty)) return { error: "Invalid bag.", status: 400 };
    const variant = typeof raw.variant === "string" && raw.variant ? raw.variant.slice(0, 40) : null;
    const qty = raw.qty as number;
    if (qty < 1 || qty > 20) return { error: "Invalid quantity.", status: 400 };
    if (wanted.some((w) => w.slug === raw.slug && w.variant === variant)) return { error: "Invalid bag.", status: 400 };
    wanted.push({ slug: raw.slug, variant, qty });
  }

  const products = await getProductsBySlugs([...new Set(wanted.map((w) => w.slug))]);
  const items: OrderItem[] = [];
  for (const w of wanted) {
    const p = products.find((x) => x.slug === w.slug);
    if (!p) return { error: "Something in your bag is no longer available. Please review your bag.", status: 409 };
    const v = findVariant(p, w.variant);
    if (hasVariants(p) !== Boolean(v)) {
      return { error: `Please choose an option for "${p.name}" again.`, status: 409 };
    }
    const stock = lineStock(p, v);
    const name = lineName(p, v);
    if (stock < w.qty) {
      return {
        error: stock > 0 ? `Only ${stock} of "${name}" left. Please update your bag.` : `"${name}" just sold out. Please update your bag.`,
        status: 409,
      };
    }
    items.push({
      slug: p.slug,
      sku: v ? `${p.sku}-${v.key.toUpperCase()}` : p.sku,
      name,
      price: linePrice(p, v),
      qty: w.qty,
      weight_grams: p.weight_grams,
      gst_rate: Number(p.gst_rate),
      hsn: p.hsn,
      ...(v ? { variant: v.key } : {}),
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

  const afterDiscount = subtotal - discount;
  const codAvailable = codAllowed(afterDiscount);
  if (paymentMethod === "cod" && !codAvailable) {
    return {
      error: site.cod.enabled
        ? `Cash on delivery is available on orders up to ₹${site.cod.maxOrder.toLocaleString("en-IN")}. Please pay online.`
        : "Cash on delivery is not available. Please pay online.",
      status: 400,
    };
  }
  const codFee = paymentMethod === "cod" ? site.cod.fee : 0;
  const shipping = shippingFor(afterDiscount) + codFee;
  return {
    items,
    subtotal,
    discount,
    couponCode,
    couponError,
    shipping,
    codFee,
    codAvailable,
    paymentMethod,
    total: afterDiscount + shipping,
  };
}
