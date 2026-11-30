import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/env";
import { isUuid } from "@/lib/orders";
import { currentAdmin, supabaseAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function guard() {
  if (!hasSupabaseAdmin) return bad("Supabase is not set up.", 503);
  if (!(await currentAdmin())) return bad("Admins only.", 401);
  return null;
}

export async function GET() {
  const stop = await guard();
  if (stop) return stop;
  const { data, error } = await supabaseAdmin()
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return bad(error.message, 500);
  return NextResponse.json({ products: data });
}

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

// Create (no id) or update (with id) a product.
export async function POST(request: Request) {
  const stop = await guard();
  if (stop) return stop;
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request.");
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : NaN);

  const name = str(b.name, 120);
  const row = {
    name,
    slug: slugify(str(b.slug, 80) || name),
    sku: str(b.sku, 40).toUpperCase(),
    category: str(b.category, 60),
    description: str(b.description, 4000),
    price: int(b.price),
    mrp: b.mrp === null || b.mrp === undefined || b.mrp === "" ? null : int(b.mrp),
    stock: int(b.stock),
    weight_grams: int(b.weight_grams),
    active: b.active !== false,
    gst_rate: typeof b.gst_rate === "number" ? b.gst_rate : 18,
    hsn: str(b.hsn, 12).replace(/[^0-9]/g, ""),
    sort_order: Number.isInteger(b.sort_order) ? Math.max(0, Math.min(9999, b.sort_order as number)) : 100,
    variants: [] as Array<{ key: string; label: string; stock: number; price: number | null }>,
    images: Array.isArray(b.images)
      ? (b.images as unknown[]).filter((u): u is string => typeof u === "string" && /^https:\/\//.test(u)).slice(0, 8)
      : [],
  };
  if (Array.isArray(b.variants)) {
    const keys = new Set<string>();
    for (const raw of (b.variants as Array<Record<string, unknown>>).slice(0, 30)) {
      const label = str(raw?.label, 60);
      const key = slugify(str(raw?.key, 30) || label).slice(0, 30);
      const stock = int(raw?.stock);
      const price = raw?.price === null || raw?.price === undefined || raw?.price === "" ? null : int(raw.price);
      if (!label || !key) return bad("Each option needs a name.");
      if (keys.has(key)) return bad(`Two options are called "${label}". Give each a different name.`);
      if (!(stock >= 0)) return bad(`Stock for "${label}" must be a whole number.`);
      if (price !== null && !(price >= 0)) return bad(`Price for "${label}" must be empty or a whole number of rupees.`);
      keys.add(key);
      row.variants.push({ key, label, stock, price });
    }
    // With options, the product's stock is the total of its options.
    if (row.variants.length) row.stock = row.variants.reduce((s, v) => s + v.stock, 0);
  }
  if (!row.name || !row.slug) return bad("Name is required.");
  if (!row.sku) return bad("Product code (SKU) is required.");
  if (!row.category) return bad("Category is required.");
  if (!(row.price >= 0)) return bad("Price must be a whole number of rupees.");
  if (row.mrp !== null && !(row.mrp >= row.price)) return bad("MRP must be empty or at least the price.");
  if (!(row.stock >= 0)) return bad("Stock must be a whole number.");
  if (!(row.weight_grams > 0)) return bad("Weight in grams must be more than 0.");
  if (![0, 3, 5, 12, 18, 28].includes(row.gst_rate)) return bad("GST rate must be 0, 3, 5, 12, 18 or 28.");

  const admin = supabaseAdmin();
  const query = isUuid(b.id)
    ? admin.from("products").update(row).eq("id", b.id).select("*").single()
    : admin.from("products").insert(row).select("*").single();
  const { data, error } = await query;
  if (error) {
    const duplicate = error.code === "23505";
    return bad(duplicate ? "Another product already uses that web address (slug) or SKU." : error.message, duplicate ? 409 : 500);
  }
  return NextResponse.json({ product: data });
}
