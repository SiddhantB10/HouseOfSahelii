import { NextResponse } from "next/server";
import { adminOnly, bad, readJson } from "@/lib/admin-guard";
import { isUuid } from "@/lib/orders";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  const stop = await adminOnly();
  if (stop) return stop;
  const { data, error } = await supabaseAdmin()
    .from("contact_messages")
    .select("*")
    .order("handled", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ messages: data });
}

// Mark a message as dealt with (or not).
export async function PATCH(request: Request) {
  const stop = await adminOnly();
  if (stop) return stop;
  const b = await readJson(request);
  if (!b || !isUuid(b.id) || typeof b.handled !== "boolean") return bad("Invalid request.");
  const { error } = await supabaseAdmin().from("contact_messages").update({ handled: b.handled }).eq("id", b.id);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ ok: true });
}
