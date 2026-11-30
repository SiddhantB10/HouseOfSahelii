// GST invoice maths. Pure functions: safe on the server and in the browser.
import { site } from "./config";
import type { Order } from "./types";

export type InvoiceLine = {
  description: string;
  hsn: string;
  qty: number;
  rate: number; // GST %
  amount: number; // GST-inclusive amount actually charged, after discount
  taxable: number;
  tax: number;
};

export type Seller = { name: string; address: string; state: string; gstin: string; email: string; phone: string };

const round2 = (n: number) => Math.round(n * 100) / 100;
const norm = (s: string) => s.trim().toLowerCase().replace(/[^a-z]/g, "");

/**
 * Splits each GST-inclusive amount into taxable value and tax. Any coupon discount is shared
 * across the items in proportion to their value. Lines always add up to the order total.
 */
export function invoiceLines(order: Order): InvoiceLine[] {
  const lines: InvoiceLine[] = [];
  const discount = order.discount ?? 0;
  let discountLeft = discount;
  order.items.forEach((item, idx) => {
    const gross = item.price * item.qty;
    const share = idx === order.items.length - 1 ? discountLeft : Math.round((discount * gross) / Math.max(order.subtotal, 1));
    discountLeft -= share;
    const amount = gross - share;
    const rate = Number(item.gst_rate ?? 18);
    const taxable = round2(amount / (1 + rate / 100));
    lines.push({
      description: item.name + (item.sku ? ` (${item.sku})` : ""),
      hsn: item.hsn ?? "",
      qty: item.qty,
      rate,
      amount,
      taxable,
      tax: round2(amount - taxable),
    });
  });
  if (order.shipping > 0) {
    const rate = site.shippingGstRate;
    const taxable = round2(order.shipping / (1 + rate / 100));
    lines.push({ description: order.cod_fee ? "Shipping and COD fee" : "Shipping", hsn: "", qty: 1, rate, amount: order.shipping, taxable, tax: round2(order.shipping - taxable) });
  }
  return lines;
}

/** Same state as the seller: CGST + SGST. Different state: IGST. */
export function isIntraState(order: Order, sellerState: string): boolean {
  return norm(order.address.state) !== "" && norm(order.address.state) === norm(sellerState);
}
