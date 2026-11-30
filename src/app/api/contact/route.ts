import { NextResponse } from "next/server";
import { sendContactAlert } from "@/lib/emails";
import { hasSupabaseAdmin } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Contact form. Saves the message (shown in /admin) and emails the store owner.
export async function POST(request: Request) {
  const limited = rateLimit(request, "contact", 5, 600);
  if (limited) return limited;
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request.");
  }
  // Hidden "website" field: people never fill it in, simple spam bots do.
  if (typeof b.website === "string" && b.website.trim()) return NextResponse.json({ ok: true });

  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const m = {
    name: text(b.name, 80),
    email: text(b.email, 120).toLowerCase(),
    phone: text(b.phone, 20),
    message: text(b.message, 3000),
  };
  if (m.name.length < 2) return bad("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) return bad("Please enter a valid email address.");
  if (m.message.length < 5) return bad("Please write your message.");

  if (!hasSupabaseAdmin) return NextResponse.json({ ok: true, demo: true });

  const { error } = await supabaseAdmin().from("contact_messages").insert(m);
  if (error) {
    console.error("Contact save failed", error);
    return bad("We could not send your message. Please email us instead.", 500);
  }
  await sendContactAlert(m);
  return NextResponse.json({ ok: true });
}
