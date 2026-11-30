import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inr } from "@/lib/config";
import { hasSupabaseAdmin } from "@/lib/env";
import { getOrder } from "@/lib/orders";
import { currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const statusText: Record<string, string> = {
  pending: "Waiting for payment",
  paid: "Paid. We are packing it",
  packed: "Packed. Waiting for courier pickup",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export default async function OrderPage({ params, searchParams }: Props) {
  const { id } = await params;

  if (id === "demo") {
    const q = await searchParams;
    const n = typeof q.n === "string" ? q.n.slice(0, 30) : "";
    const t = typeof q.t === "string" ? Number(q.t) : 0;
    return (
      <main className="view narrow">
        <header className="hero">
          <div className="eyebrow">Demo order</div>
          <h1>Thank you, saheli!</h1>
        </header>
        <section className="sheet glass">
          <p style={{ margin: 0 }}>
            This was a demo order{n ? ` (${n})` : ""}
            {Number.isFinite(t) && t > 0 ? ` for ${inr(t)}` : ""}. No payment was taken and nothing was saved.
          </p>
          <Link className="btn" href="/shop">
            Keep browsing
          </Link>
        </section>
      </main>
    );
  }

  if (!hasSupabaseAdmin) notFound();
  const order = await getOrder(id);
  if (!order) notFound();
  const user = await currentUser();
  const isOwner = Boolean(user && order.user_id === user.id);

  return (
    <main className="view narrow">
      <header className="hero">
        <div className="eyebrow">Order {order.order_number}</div>
        <h1>{order.status === "pending" ? "Payment not completed" : "Thank you, saheli!"}</h1>
      </header>

      <section className="sheet glass">
        <div>
          <span className="status">{order.status}</span>
          <p style={{ margin: "10px 0 0" }}>{statusText[order.status]}</p>
          {order.awb ? <p className="muted" style={{ margin: "4px 0 0" }}>Tracking number (AWB): {order.awb}</p> : null}
        </div>

        <div className="rows">
          {order.items.map((i) => (
            <div className="row" key={i.slug}>
              <span>
                {i.name} × {i.qty}
              </span>
              <span className="price">{inr(i.price * i.qty)}</span>
            </div>
          ))}
          {order.discount ? (
            <div className="row">
              <span>Coupon {order.coupon_code}</span>
              <span className="price">−{inr(order.discount)}</span>
            </div>
          ) : null}
          <div className="row">
            <span>Shipping</span>
            <span className="price">{order.shipping === 0 ? "Free" : inr(order.shipping)}</span>
          </div>
          <div className="row">
            <span>Total</span>
            <span className="total">{inr(order.total)}</span>
          </div>
        </div>

        {/* This page opens from a link, so it shows only part of the address. */}
        <p className="muted" style={{ margin: 0 }}>
          Delivering to {order.name.split(" ")[0]} in {order.address.city}, {order.address.pincode}. A
          confirmation was sent to your email.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn" href="/shop">
            Keep browsing
          </Link>
          {isOwner && order.status !== "pending" && order.status !== "cancelled" ? (
            <Link className="btn light" href={`/order/${order.id}/invoice`}>
              GST invoice
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
