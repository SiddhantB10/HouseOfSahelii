import { NextResponse } from "next/server";
import { getProductsBySlugs } from "@/lib/products";

// Used by the bag and checkout pages to look up what is in the bag.
export async function GET(request: Request) {
  const slugs = (new URL(request.url).searchParams.get("slugs") ?? "").split(",").filter(Boolean);
  try {
    return NextResponse.json({ products: await getProductsBySlugs(slugs) });
  } catch {
    return NextResponse.json({ error: "Could not load products" }, { status: 500 });
  }
}
