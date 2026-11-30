// Public settings. Safe to import from both server and browser code.

export const site = {
  name: "House of Sahelii",
  tagline: "Gifts and home, for your people.",
  // Shipping rule: free at or above this basket value (after any coupon), otherwise a flat fee (rupees).
  freeShippingMin: 599,
  flatShipping: 70,
  // Default parcel box used for Shiprocket (centimetres).
  box: { length: 20, breadth: 15, height: 10 },
  // Products at or below this stock level show up as "low stock" in /admin and in alert emails.
  lowStockLevel: 3,
  // GST rate applied to the shipping charge on invoices. Confirm with your CA.
  shippingGstRate: 18,
  // Cash on delivery. The fee is added to shipping. Orders above codMaxOrder must be paid online.
  cod: { enabled: true, fee: 49, maxOrder: 5000 },
  // Shown on product pages until a real courier estimate is available.
  deliveryDays: { min: 4, max: 7 },
};

/** Whether cash on delivery can be offered for a basket of this value (after any coupon). */
export function codAllowed(amountAfterDiscount: number): boolean {
  return site.cod.enabled && amountAfterDiscount > 0 && amountAfterDiscount <= site.cod.maxOrder;
}

export const hasSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export function shippingFor(amountAfterDiscount: number): number {
  if (amountAfterDiscount <= 0) return 0;
  return amountAfterDiscount >= site.freeShippingMin ? 0 : site.flatShipping;
}

export function inr(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

/** Rupees with paise, for invoices. */
export function inr2(n: number): string {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
