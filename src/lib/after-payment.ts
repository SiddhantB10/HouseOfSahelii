import { site } from "./config";
import { sendNewOrderAlert, sendOrderConfirmation } from "./emails";
import { getOrder } from "./orders";
import { supabaseAdmin } from "./supabase/server";

/** Runs once when an order becomes paid: customer email, owner alert, low-stock check. Never throws. */
export async function afterPayment(orderId: string): Promise<void> {
  try {
    const order = await getOrder(orderId);
    if (!order) return;
    const { data } = await supabaseAdmin()
      .from("products")
      .select("name, sku, stock")
      .in("slug", order.items.map((i) => i.slug))
      .lte("stock", site.lowStockLevel);
    await Promise.all([
      sendOrderConfirmation(order),
      sendNewOrderAlert(order, (data ?? []) as Array<{ name: string; sku: string; stock: number }>),
    ]);
  } catch (err) {
    console.error("After-payment tasks failed", err);
  }
}
