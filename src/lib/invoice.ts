// The secret link that lets a customer open their own invoice (sent in the confirmation email).
import { hmacSha256Hex, safeEqual } from "./crypto";
import { siteUrl } from "./env";

async function tokenFor(orderId: string): Promise<string> {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return (await hmacSha256Hex(secret, "invoice:" + orderId)).slice(0, 32);
}

export async function invoiceLink(orderId: string): Promise<string> {
  return `${siteUrl()}/order/${orderId}/invoice?k=${await tokenFor(orderId)}`;
}

export async function invoiceTokenOk(orderId: string, token: unknown): Promise<boolean> {
  if (typeof token !== "string" || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  return safeEqual(await tokenFor(orderId), token);
}
