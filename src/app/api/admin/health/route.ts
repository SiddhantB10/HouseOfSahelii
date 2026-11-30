import { AwsClient } from "aws4fetch";
import { NextResponse } from "next/server";
import { adminEmails, hasR2, hasRazorpay, hasResend, hasShiprocket, hasSupabaseAdmin, siteUrl } from "@/lib/env";
import { currentAdmin, supabaseAdmin } from "@/lib/supabase/server";
import type { Health } from "@/lib/types";

const TIMEOUT = 8000;
const timed = (url: string, init: RequestInit = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT) });

// Checks that each service's keys are present and actually work. Admin only.
export async function GET() {
  if (hasSupabaseAdmin && !(await currentAdmin())) {
    return NextResponse.json({ error: "Admins only." }, { status: 401 });
  }
  const e = process.env;
  const out: Health = [];

  // Supabase: can we read the tables the site needs?
  if (!hasSupabaseAdmin) out.push({ service: "Supabase (database)", configured: false, ok: null, detail: "Add the three Supabase values to .env.local." });
  else {
    const db = supabaseAdmin();
    const tables = ["products", "orders", "coupons", "addresses", "wishlist_items", "reviews", "contact_messages"];
    const results = await Promise.all(tables.map((t) => db.from(t).select("*", { count: "exact", head: true })));
    const missing = tables.filter((_, i) => results[i].error);
    out.push({
      service: "Supabase (database)",
      configured: true,
      ok: missing.length === 0,
      detail: missing.length ? `Missing or unreadable: ${missing.join(", ")}. Run supabase/schema.sql again.` : "Connected. All tables found.",
    });
  }
  out.push({
    service: "Admin access",
    configured: adminEmails().length > 0,
    ok: adminEmails().length > 0 ? true : null,
    detail: adminEmails().length ? `${adminEmails().length} admin email(s) set.` : "Add your email to ADMIN_EMAILS.",
  });

  // Razorpay: list one order with the keys.
  if (!hasRazorpay) out.push({ service: "Razorpay (payments)", configured: false, ok: null, detail: "Add the Razorpay key id and secret." });
  else {
    try {
      const res = await timed("https://api.razorpay.com/v1/orders?count=1", {
        headers: { Authorization: "Basic " + btoa(`${e.NEXT_PUBLIC_RAZORPAY_KEY_ID}:${e.RAZORPAY_KEY_SECRET}`) },
      });
      const mode = (e.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "").startsWith("rzp_live_") ? "LIVE mode" : "test mode";
      out.push({
        service: "Razorpay (payments)",
        configured: true,
        ok: res.ok,
        detail: res.ok ? `Keys work (${mode}).${e.RAZORPAY_WEBHOOK_SECRET ? "" : " Webhook secret not set yet."}` : `Razorpay refused the keys (${res.status}).`,
      });
    } catch {
      out.push({ service: "Razorpay (payments)", configured: true, ok: false, detail: "Could not reach Razorpay." });
    }
  }

  // Resend: a sending-only key cannot list domains, so a 401 here is not always a problem.
  if (!hasResend) out.push({ service: "Resend (emails)", configured: false, ok: null, detail: "Add RESEND_API_KEY and EMAIL_FROM." });
  else {
    try {
      const res = await timed("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${e.RESEND_API_KEY}` } });
      if (res.ok) {
        const d = (await res.json()) as { data?: Array<{ name: string; status: string }> };
        const verified = (d.data ?? []).filter((x) => x.status === "verified").map((x) => x.name);
        out.push({
          service: "Resend (emails)",
          configured: true,
          ok: verified.length > 0,
          detail: verified.length ? `Verified domain: ${verified.join(", ")}.` : "Key works, but no verified domain yet.",
        });
      } else {
        out.push({ service: "Resend (emails)", configured: true, ok: null, detail: `Key set (it may be a sending-only key, ${res.status}). Place a test order to confirm emails arrive.` });
      }
    } catch {
      out.push({ service: "Resend (emails)", configured: true, ok: false, detail: "Could not reach Resend." });
    }
  }

  // Cloudflare R2: check the bucket exists with these keys.
  if (!hasR2) out.push({ service: "Cloudflare R2 (photos)", configured: false, ok: null, detail: "Add the five R2 values." });
  else {
    try {
      const client = new AwsClient({ accessKeyId: e.R2_ACCESS_KEY_ID as string, secretAccessKey: e.R2_SECRET_ACCESS_KEY as string, service: "s3", region: "auto" });
      const res = await client.fetch(`https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${e.R2_BUCKET}?list-type=2&max-keys=1`, { signal: AbortSignal.timeout(TIMEOUT) });
      out.push({ service: "Cloudflare R2 (photos)", configured: true, ok: res.ok, detail: res.ok ? `Bucket "${e.R2_BUCKET}" reachable.` : `R2 refused the request (${res.status}). Check the keys and bucket name.` });
    } catch {
      out.push({ service: "Cloudflare R2 (photos)", configured: true, ok: false, detail: "Could not reach R2." });
    }
  }

  // Shiprocket: try to log in.
  if (!hasShiprocket) out.push({ service: "Shiprocket (shipping)", configured: false, ok: null, detail: "Add the Shiprocket API user's email and password." });
  else {
    try {
      const res = await timed("https://apiv2.shiprocket.in/v1/external/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: e.SHIPROCKET_EMAIL, password: e.SHIPROCKET_PASSWORD }),
      });
      out.push({ service: "Shiprocket (shipping)", configured: true, ok: res.ok, detail: res.ok ? "API login works." : `Shiprocket refused the login (${res.status}).` });
    } catch {
      out.push({ service: "Shiprocket (shipping)", configured: true, ok: false, detail: "Could not reach Shiprocket." });
    }
  }

  const sellerSet = Boolean(e.SELLER_NAME && e.SELLER_GSTIN && e.SELLER_STATE);
  out.push({ service: "Invoice seller details", configured: sellerSet, ok: sellerSet ? true : null, detail: sellerSet ? "Set." : "Add SELLER_NAME, SELLER_ADDRESS, SELLER_STATE and SELLER_GSTIN." });
  out.push({
    service: "Site address",
    configured: Boolean(e.NEXT_PUBLIC_SITE_URL),
    ok: siteUrl().startsWith("https://") ? true : null,
    detail: `${siteUrl()}${siteUrl().startsWith("https://") ? "" : " (use your https:// domain when live)"}`,
  });

  return NextResponse.json({ health: out });
}
