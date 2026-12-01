// A GST tax invoice. No hooks, so it renders on the server (invoice page) and in the browser (demo admin).
import { inr2 } from "@/lib/config";
import { invoiceLines, isIntraState, type Seller } from "@/lib/gst";
import type { Order } from "@/lib/types";

export default function InvoiceView({ order, seller }: { order: Order; seller: Seller }) {
  const lines = invoiceLines(order);
  const intra = isIntraState(order, seller.state);
  const taxable = lines.reduce((s, l) => s + l.taxable, 0);
  const tax = lines.reduce((s, l) => s + l.tax, 0);
  const date = new Date(order.paid_at ?? order.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const a = order.address;

  return (
    <article className="invoice invoice-print">
      <header className="inv-head">
        <div>
          <div className="inv-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.png" width={33} height={48} alt="" className="inv-mark" />
            <span>HOUSE OF</span>
            <b>SAHELII</b>
          </div>
          <p>
            {seller.name}
            <br />
            {seller.address}, {seller.state}
            <br />
            GSTIN: {seller.gstin}
            <br />
            {seller.email} · {seller.phone}
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <h2>Tax invoice</h2>
          <p>
            Invoice no. {order.order_number}
            <br />
            Date: {date}
            <br />
            Place of supply: {a.state}
          </p>
        </div>
      </header>

      <section className="inv-to">
        <b>Billed and shipped to</b>
        <p>
          {order.name}
          <br />
          {[a.line1, a.line2].filter(Boolean).join(", ")}
          <br />
          {a.city}, {a.state} {a.pincode}
          <br />
          {order.phone} · {order.email}
        </p>
      </section>

      <div className="table-wrap">
        <table className="inv-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>HSN</th>
              <th>Qty</th>
              <th>Taxable value</th>
              {intra ? (
                <>
                  <th>CGST</th>
                  <th>SGST</th>
                </>
              ) : (
                <th>IGST</th>
              )}
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const half = Math.round((l.tax / 2) * 100) / 100;
              return (
                <tr key={i}>
                  <td>{l.description}</td>
                  <td>{l.hsn || "—"}</td>
                  <td>{l.qty}</td>
                  <td>{inr2(l.taxable)}</td>
                  {intra ? (
                    <>
                      <td>
                        {inr2(half)} <small>({l.rate / 2}%)</small>
                      </td>
                      <td>
                        {inr2(Math.round((l.tax - half) * 100) / 100)} <small>({l.rate / 2}%)</small>
                      </td>
                    </>
                  ) : (
                    <td>
                      {inr2(l.tax)} <small>({l.rate}%)</small>
                    </td>
                  )}
                  <td>{inr2(l.amount)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Total</td>
              <td>{inr2(taxable)}</td>
              {intra ? <td colSpan={2}>{inr2(tax)}</td> : <td>{inr2(tax)}</td>}
              <td>
                <b>{inr2(order.total)}</b>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <footer className="inv-foot">
        {order.discount ? (
          <p>
            Includes coupon {order.coupon_code} discount of {inr2(order.discount)}, shared across the items.
          </p>
        ) : null}
        <p>Prices include GST. Paid online{order.razorpay_payment_id ? ` (payment ${order.razorpay_payment_id})` : ""}.</p>
        <p>This is a computer-generated invoice and does not need a signature.</p>
      </footer>
    </article>
  );
}
