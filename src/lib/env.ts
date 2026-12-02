// Server-only settings. Never import this from a "use client" file.
import { hasSupabase } from "./config";

const e = process.env;

export const hasSupabaseAdmin = hasSupabase && Boolean(e.SUPABASE_SERVICE_ROLE_KEY);
export const hasRazorpay = Boolean(e.NEXT_PUBLIC_RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET);
export const hasResend = Boolean(e.RESEND_API_KEY && e.EMAIL_FROM);
export const hasR2 = Boolean(
  e.R2_ACCOUNT_ID && e.R2_ACCESS_KEY_ID && e.R2_SECRET_ACCESS_KEY && e.R2_BUCKET && e.R2_PUBLIC_URL,
);
export const hasShiprocket = Boolean(e.SHIPROCKET_EMAIL && e.SHIPROCKET_PASSWORD);

/** Real orders and payments need both the database and Razorpay. Otherwise checkout is a demo. */
export const liveCheckout = hasSupabaseAdmin && hasRazorpay;

export function adminEmails(): string[] {
  return (e.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** Where store alerts (new orders, low stock, contact messages) are emailed. */
export function alertEmail(): string | null {
  return (e.STORE_ALERT_EMAIL ?? "").trim() || adminEmails()[0] || null;
}

/**
 * The site's public address, for links in emails, the sitemap and search engines. Set
 * NEXT_PUBLIC_SITE_URL for a custom domain; on Vercel it falls back to the address Vercel gives
 * the project, so links never point at localhost on the live site.
 */
export function siteUrl(): string {
  const host = e.VERCEL_PROJECT_PRODUCTION_URL || e.VERCEL_URL;
  const url = e.NEXT_PUBLIC_SITE_URL?.trim() || (host ? `https://${host}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

/** Seller details printed on GST invoices. */
export function seller() {
  return {
    name: e.SELLER_NAME || "[Registered business name]",
    address: e.SELLER_ADDRESS || "[Business address]",
    state: e.SELLER_STATE || "[State]",
    gstin: e.SELLER_GSTIN || "[GSTIN]",
    email: e.SELLER_EMAIL || "[Email]",
    phone: e.SELLER_PHONE || "[Phone]",
  };
}
