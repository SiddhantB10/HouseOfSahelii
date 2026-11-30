import { NextResponse } from "next/server";
import { hasR2 } from "@/lib/env";
import { uploadToR2 } from "@/lib/r2";
import { currentAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const MAX_BYTES = 2 * 1024 * 1024;

// Uploads one product photo to Cloudflare R2 and returns its public link.
export async function POST(request: Request) {
  if (!(await currentAdmin())) return bad("Admins only.", 401);
  if (!hasR2) return bad("Cloudflare R2 is not set up. Add its details to .env.local.", 503);

  const form = await request.formData();
  const file = form.get("file");
  const sku = String(form.get("sku") ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 40);
  if (!(file instanceof File)) return bad("No file received.");
  if (!sku) return bad("Enter the product code (SKU) before uploading photos.");
  const ext = TYPES[file.type];
  if (!ext) return bad("Photos must be WebP, JPEG or PNG.");
  if (file.size > MAX_BYTES) return bad("Photo is larger than 2 MB.");

  try {
    const key = `products/${sku}/${Date.now()}.${ext}`;
    const url = await uploadToR2(key, await file.arrayBuffer(), file.type);
    return NextResponse.json({ url });
  } catch (err) {
    console.error("Upload failed", err);
    return bad("Upload failed. Please try again.", 502);
  }
}
