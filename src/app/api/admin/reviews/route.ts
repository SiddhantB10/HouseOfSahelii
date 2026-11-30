import { NextResponse } from "next/server";
import { adminOnly, bad, readJson } from "@/lib/admin-guard";
import { isUuid } from "@/lib/orders";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  const stop = await adminOnly();
  if (stop) return stop;
  const { data, error } = await supabaseAdmin()
    .from("reviews")
    .select("id, product_slug, name, rating, body, approved, created_at")
    .order("approved", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ reviews: data });
}

// Approve or hide a review.
export async function PATCH(request: Request) {
  const stop = await adminOnly();
  if (stop) return stop;
  const b = await readJson(request);
  if (!b || !isUuid(b.id) || typeof b.approved !== "boolean") return bad("Invalid request.");
  const { error } = await supabaseAdmin().from("reviews").update({ approved: b.approved }).eq("id", b.id);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const stop = await adminOnly();
  if (stop) return stop;
  const b = await readJson(request);
  if (!b || !isUuid(b.id)) return bad("Invalid request.");
  const { error } = await supabaseAdmin().from("reviews").delete().eq("id", b.id);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ ok: true });
}
