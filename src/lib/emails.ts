import { inr, site } from "./config";
import { alertEmail, hasResend, siteUrl } from "./env";
import { invoiceLink } from "./invoice";
import type { Order } from "./types";

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

async function send(to: string, subject: string, html: string): Promise<void> {
  if (!hasResend) return;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  });
  if (!res.ok) throw new Error(`Resend failed (${res.status}): ${await res.text()}`);
}

function wrap(body: string): string {
  return `<div style="background:#FFF7EC;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#4A1230">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
    <img src="${siteUrl()}/brand/logo-mark.png" width="33" height="48" alt="House of Sahelii" style="display:block;margin:0 0 10px;border:0" />
    <div style="font-size:12px;letter-spacing:4px;color:#7A4560">HOUSE OF</div>
    <div style="font-size:24px;letter-spacing:6px;font-weight:bold;margin-bottom:20px">SAHELII</div>
    ${body}
    <p style="font-size:13px;color:#7A4560;margin-top:28px">${esc(site.tagline)}</p>
  </div></div>`;
}

/** Order confirmation. Never throws: a failed email must not fail a paid order. */
export async function sendOrderConfirmation(order: Order): Promise<void> {
  try {
    const rows = order.items
      .map(
        (i) =>
          `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.qty}</td><td style="padding:6px 0;text-align:right">${inr(i.price * i.qty)}</td></tr>`,
      )
      .join("");
    const html = wrap(`
      <h1 style="font-size:22px;margin:0 0 8px">Thank you, ${esc(order.name.split(" ")[0])}!</h1>
      <p style="margin:0 0 16px">We have your order <b>${esc(order.order_number)}</b> and are getting it ready.${
        order.payment_method === "cod" ? ` Please keep ${inr(order.total)} ready in cash or UPI for the courier.` : ""
      }</p>
      <table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
        ${order.discount ? `<tr><td style="padding:6px 0">Coupon ${esc(order.coupon_code ?? "")}</td><td style="padding:6px 0;text-align:right">−${inr(order.discount)}</td></tr>` : ""}
        <tr><td style="padding:6px 0;border-top:1px solid #EAD9CF">${order.cod_fee ? "Shipping and COD fee" : "Shipping"}</td><td style="padding:6px 0;border-top:1px solid #EAD9CF;text-align:right">${order.shipping === 0 ? "Free" : inr(order.shipping)}</td></tr>
        <tr><td style="padding:6px 0;font-weight:bold">${order.payment_method === "cod" ? "To pay on delivery" : "Total paid"}</td><td style="padding:6px 0;text-align:right;font-weight:bold">${inr(order.total)}</td></tr>
      </table>
      <p style="margin:16px 0 0">Delivering to: ${esc(order.address.line1)}, ${esc(order.address.city)} ${esc(order.address.pincode)}</p>
      <p style="margin:20px 0 0"><a href="${siteUrl()}/order/${order.id}" style="background:#4A1230;color:#FFF7EC;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">View your order</a></p>
      <p style="margin:14px 0 0;font-size:14px"><a href="${await invoiceLink(order.id)}" style="color:#4A1230">Download your GST invoice</a></p>`);
    await send(order.email, `Your House of Sahelii order ${order.order_number}`, html);
  } catch (err) {
    console.error("Order email failed", err);
  }
}

export async function sendShippedEmail(order: Order): Promise<void> {
  try {
    const html = wrap(`
      <h1 style="font-size:22px;margin:0 0 8px">Your order is on its way</h1>
      <p style="margin:0 0 12px">Order <b>${esc(order.order_number)}</b> has been handed to the courier.</p>
      ${order.awb ? `<p style="margin:0">Tracking number (AWB): <b>${esc(order.awb)}</b></p>` : ""}
      <p style="margin:20px 0 0"><a href="${siteUrl()}/order/${order.id}" style="background:#4A1230;color:#FFF7EC;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">View your order</a></p>`);
    await send(order.email, `Shipped: your House of Sahelii order ${order.order_number}`, html);
  } catch (err) {
    console.error("Shipped email failed", err);
  }
}

/** Tells the store owner about a new paid order, plus any products now running low. */
export async function sendNewOrderAlert(
  order: Order,
  lowStock: Array<{ name: string; sku: string; stock: number }>,
): Promise<void> {
  const to = alertEmail();
  if (!to) return;
  try {
    const items = order.items.map((i) => `<li>${esc(i.name)} × ${i.qty}</li>`).join("");
    const low = lowStock.length
      ? `<p style="margin:16px 0 4px;font-weight:bold">Running low:</p><ul style="margin:0;padding-left:18px">${lowStock
          .map((p) => `<li>${esc(p.name)} (${esc(p.sku)}): ${p.stock} left</li>`)
          .join("")}</ul>`
      : "";
    const short = order.stock_short
      ? `<p style="margin:0 0 12px;padding:10px 12px;background:#FDE8E8;border-radius:8px;color:#8A1C1C"><b>Not enough stock.</b> This order was paid for more than was left. Restock or refund the customer.</p>`
      : "";
    const cod = order.payment_method === "cod"
      ? `<p style="margin:0 0 8px"><b>Cash on delivery</b>: collect ${inr(order.total)}.</p>`
      : "";
    const html = wrap(`
      <h1 style="font-size:22px;margin:0 0 8px">New order ${esc(order.order_number)}: ${inr(order.total)}</h1>${short}${cod}
      <p style="margin:0 0 8px">${esc(order.name)}, ${esc(order.address.city)} ${esc(order.address.pincode)}</p>
      <ul style="margin:0;padding-left:18px">${items}</ul>${low}
      <p style="margin:20px 0 0"><a href="${siteUrl()}/admin" style="background:#4A1230;color:#FFF7EC;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">Open store admin</a></p>`);
    const tag = order.stock_short ? "⚠ Short on stock · " : order.payment_method === "cod" ? "COD · " : "";
    await send(to, `${tag}New order ${order.order_number} · ${inr(order.total)}`, html);
  } catch (err) {
    console.error("New order alert failed", err);
  }
}

export async function sendContactAlert(m: { name: string; email: string; phone: string; message: string }): Promise<void> {
  const to = alertEmail();
  if (!to) return;
  try {
    const html = wrap(`
      <h1 style="font-size:22px;margin:0 0 8px">New message from ${esc(m.name)}</h1>
      <p style="margin:0 0 4px">${esc(m.email)}${m.phone ? " · " + esc(m.phone) : ""}</p>
      <p style="margin:12px 0 0;white-space:pre-line">${esc(m.message)}</p>`);
    await send(to, `Contact form: ${m.name}`, html);
  } catch (err) {
    console.error("Contact alert failed", err);
  }
}
