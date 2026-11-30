// Which status changes make sense, and how each status reads to people.
// Safe to import from both server and browser code.
import type { Order, OrderStatus } from "./types";

const FULFILMENT: OrderStatus[] = ["paid", "packed", "shipped", "delivered"];

/** Statuses an admin can move an order to from `from` (including staying put). */
export function allowedNext(from: OrderStatus): OrderStatus[] {
  switch (from) {
    case "pending":
      // Not paid yet. Only Razorpay (or a COD confirmation) can make it "paid".
      return ["pending", "cancelled"];
    case "paid":
    case "packed":
    case "shipped":
    case "delivered":
      return [...FULFILMENT, "cancelled", "refunded"];
    case "cancelled":
      // A cancelled prepaid order still needs its money sent back.
      return ["cancelled", "refunded"];
    case "refunded":
      return ["refunded"];
  }
}

/** A reason the change is not allowed, or null when it is fine. */
export function statusChangeProblem(from: OrderStatus, to: OrderStatus): string | null {
  if (allowedNext(from).includes(to)) return null;
  if (from === "pending") return "This order has not been paid. It can only be cancelled.";
  if (from === "refunded") return "This order has been refunded and cannot be changed.";
  return `An order that is ${from} cannot be moved to ${to}.`;
}

/** The status as customers and admins should read it. */
export function statusLabel(o: Pick<Order, "status" | "payment_method">): string {
  if (o.status === "paid") return o.payment_method === "cod" ? "Confirmed" : "Paid";
  return o.status.charAt(0).toUpperCase() + o.status.slice(1);
}

export function statusText(o: Pick<Order, "status" | "payment_method" | "total">, inr: (n: number) => string): string {
  const cod = o.payment_method === "cod";
  switch (o.status) {
    case "pending":
      return "Waiting for payment";
    case "paid":
      return cod ? `Confirmed. We are packing it. Pay ${inr(o.total)} when it arrives.` : "Paid. We are packing it.";
    case "packed":
      return "Packed. Waiting for courier pickup.";
    case "shipped":
      return cod ? `On its way. Keep ${inr(o.total)} ready for the courier.` : "On its way.";
    case "delivered":
      return "Delivered. We hope you love it.";
    case "cancelled":
      return "Cancelled.";
    case "refunded":
      return "Refunded. It can take 5 to 7 working days to reach your account.";
  }
}
