import { NextResponse } from "next/server";
import { adminOnly, bad, readJson } from "@/lib/admin-guard";
import { cleanCode } from "@/lib/coupons";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  const stop = await adminOnly();
  if (stop) return stop;
  const { data, error } = await supabaseAdmin().from("coupons").select("*").order("created_at", { ascending: false });
  if (error) return bad(error.message, 500);
  return NextResponse.json({ coupons: data });
}

// Create or update a coupon (matched by code).
export async function POST(request: Request) {
  const stop = await adminOnly();
  if (stop) return stop;
  const b = await readJson(request);
  if (!b) return bad("Invalid request.");

  const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : NaN);
  const optInt = (v: unknown) => (v === null || v === undefined || v === "" ? null : int(v));
  const optDate = (v: unknown) => (typeof v === "string" && v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

  const row = {
    code: cleanCode(b.code),
    kind: b.kind === "flat" ? "flat" : "percent",
    value: int(b.value),
    min_subtotal: int(b.min_subtotal ?? 0),
    max_discount: optInt(b.max_discount),
    max_uses: optInt(b.max_uses),
    starts_at: optDate(b.starts_at),
    ends_at: optDate(b.ends_at),
    active: b.active !== false,
  };
  if (row.code.length < 3) return bad("Code must be 3 to 30 letters or numbers.");
  if (!(row.value > 0)) return bad("Value must be a whole number above 0.");
  if (row.kind === "percent" && row.value > 90) return bad("Percent coupons can be at most 90%.");
  if (!(row.min_subtotal >= 0)) return bad("Minimum order must be 0 or more.");
  if (Number.isNaN(row.max_discount as number) || Number.isNaN(row.max_uses as number)) return bad("Limits must be whole numbers or empty.");

  const { data, error } = await supabaseAdmin().from("coupons").upsert(row, { onConflict: "code" }).select("*").single();
  if (error) return bad(error.message, 500);
  return NextResponse.json({ coupon: data });
}
