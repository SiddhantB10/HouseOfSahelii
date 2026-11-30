"use client";
import { useState } from "react";
import { inr } from "@/lib/config";
import type { Seller } from "@/lib/gst";
import { allowedNext, statusLabel } from "@/lib/order-status";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";
import InvoiceView from "../InvoiceView";
import PrintButton from "../PrintButton";
import { isPaid, type AdminApi } from "./api";
import { Feedback, useLoad } from "./useLoad";

export default function Orders({ api, canShip, seller }: { api: AdminApi; canShip: boolean; seller: Seller }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [applied, setApplied] = useState({ q: "", status: "" });
  const [invoice, setInvoice] = useState<Order | null>(null);
  const { data: orders, setData, error, message, busy, run } = useLoad<Order[]>(
    () => api.orders(applied.q, applied.status),
    [api, applied.q, applied.status],
  );

  const replace = (o: Order) => setData((list) => (list ?? []).map((x) => (x.id === o.id ? o : x)));

  const change = (o: Order, next: OrderStatus) =>
    run(async () => {
      let awb: string | undefined;
      if (next === "shipped" && !o.awb) awb = window.prompt("Courier tracking number (AWB), if you have one:") ?? undefined;
      replace(await api.setStatus(o.id, next, awb));
    }, `Order ${o.order_number} is now ${next}.${next === "shipped" && !api.demo ? " The customer was emailed." : ""}${
      next === "cancelled" && ["paid", "packed"].includes(o.status) ? " Its stock was put back." : ""
    }${next === "cancelled" && o.payment_method === "prepaid" && o.status !== "pending" ? " Remember to refund the payment in Razorpay, then mark it refunded." : ""}`);

  const ship = (o: Order) => run(async () => replace(await api.ship(o.id)), `Order ${o.order_number} was sent to Shiprocket.`);

  if (invoice) {
    return (
      <div style={{ display: "grid", gap: 14 }}>
        <div className="no-print" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn light small" onClick={() => setInvoice(null)}>Back to orders</button>
          <PrintButton />
        </div>
        <InvoiceView order={invoice} seller={seller} />
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <form
        className="admin-filter"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied({ q, status });
        }}
      >
        <label className="field" style={{ flex: "2 1 220px" }}>
          Search
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, name, email or phone" />
        </label>
        <label className="field" style={{ flex: "1 1 140px" }}>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <button className="btn small" type="submit">Search</button>
      </form>

      <Feedback error={error} message={message} />

      {!orders ? (
        <p className="muted">Loading…</p>
      ) : orders.length === 0 ? (
        <p style={{ margin: 0 }}>No orders found.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Shipping</th><th></th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <b>{o.order_number}</b>
                    {o.payment_method === "cod" ? <span className="tag">COD</span> : null}
                    {o.stock_short ? (
                      <div className="error" style={{ margin: "4px 0" }}>
                        Paid for more than was in stock. Restock or refund.
                      </div>
                    ) : null}
                    <br />
                    <span className="muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </td>
                  <td>
                    {o.name}
                    <br />
                    <span className="muted">
                      {o.phone} · {o.email}
                      <br />
                      {[o.address.line1, o.address.line2, o.address.city, o.address.state, o.address.pincode].filter(Boolean).join(", ")}
                    </span>
                  </td>
                  <td>
                    {o.items.map((i, n) => <div key={n}>{i.name} × {i.qty}</div>)}
                    {o.coupon_code ? <div className="muted">Coupon {o.coupon_code}: −{inr(o.discount)}</div> : null}
                  </td>
                  <td>
                    {inr(o.total)}
                    <br />
                    <span className="muted">{o.payment_method === "cod" ? "Collect on delivery" : o.status === "pending" ? "Not paid" : "Paid online"}</span>
                  </td>
                  <td>
                    <select aria-label={`Status of ${o.order_number}`} value={o.status} disabled={busy} onChange={(e) => void change(o, e.target.value as OrderStatus)}>
                      {allowedNext(o.status).map((s) => <option key={s} value={s}>{s === o.status ? statusLabel(o) : s}</option>)}
                    </select>
                  </td>
                  <td>
                    {o.shiprocket_order_id ? (
                      <span className="muted">Shiprocket #{o.shiprocket_order_id}{o.awb ? ` · AWB ${o.awb}` : ""}</span>
                    ) : o.status === "paid" && canShip ? (
                      <button type="button" className="btn small" disabled={busy} onClick={() => void ship(o)}>Send to Shiprocket</button>
                    ) : (
                      <span className="muted">{o.awb ? `AWB ${o.awb}` : canShip ? "—" : "Shiprocket not set up"}</span>
                    )}
                  </td>
                  <td>
                    {isPaid(o) || o.status === "refunded" ? (
                      api.demo ? (
                        <button type="button" className="link" onClick={() => setInvoice(o)}>Invoice</button>
                      ) : (
                        <a className="link" href={`/order/${o.id}/invoice`} target="_blank" rel="noreferrer">Invoice</a>
                      )
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
