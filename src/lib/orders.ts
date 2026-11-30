import { supabaseAdmin } from "./supabase/server";
import type { Customer, Order } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}

/** e.g. HOS-261114-7K3Q */
export function newOrderNumber(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const code = Array.from(bytes, (b) => letters[b % letters.length]).join("");
  return `HOS-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${code}`;
}

const text = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Returns a cleaned customer, or a message saying what is wrong. */
export function parseCustomer(raw: unknown): Customer | string {
  const r = (raw ?? {}) as Record<string, unknown>;
  const a = (r.address ?? {}) as Record<string, unknown>;
  const customer: Customer = {
    name: text(r.name, 80),
    email: text(r.email, 120).toLowerCase(),
    phone: text(r.phone, 20).replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""),
    address: {
      line1: text(a.line1, 120),
      line2: text(a.line2, 120),
      city: text(a.city, 60),
      state: text(a.state, 60),
      pincode: text(a.pincode, 10),
    },
  };
  if (customer.name.length < 2) return "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return "Please enter a valid email address.";
  if (!/^[6-9]\d{9}$/.test(customer.phone)) return "Please enter a 10-digit Indian mobile number.";
  if (customer.address.line1.length < 4) return "Please enter your address.";
  if (customer.address.city.length < 2) return "Please enter your city.";
  if (customer.address.state.length < 2) return "Please enter your state.";
  if (!/^[1-9]\d{5}$/.test(customer.address.pincode)) return "Please enter a 6-digit PIN code.";
  return customer;
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin().from("orders").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load order: " + error.message);
  return (data as Order | null) ?? null;
}
