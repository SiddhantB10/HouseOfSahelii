import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { purchaseFor, shortName } from "@/lib/reviews";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// A signed-in customer reviews a product they bought. Reviews appear after an admin approves them.
export async function POST(request: Request) {
  const limited = rateLimit(request, "reviews", 10, 600);
  if (limited) return limited;
  if (!hasSupabaseAdmin) return bad("Reviews open once the store is live.", 503);
  const user = await currentUser();
  if (!user) return bad("Please sign in to write a review.", 401);

  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request.");
  }
  const slug = typeof b.slug === "string" && /^[a-z0-9-]{1,80}$/.test(b.slug) ? b.slug : "";
  const rating = Number.isInteger(b.rating) ? (b.rating as number) : 0;
  const body = typeof b.body === "string" ? b.body.trim().slice(0, 2000) : "";
  if (!slug) return bad("Invalid product.");
  if (rating < 1 || rating > 5) return bad("Please choose 1 to 5 stars.");
  if (body.length < 3) return bad("Please write a few words about it.");

  const purchase = await purchaseFor(user.id, slug);
  if (!purchase) return bad("Only customers who bought this piece can review it.", 403);

  const { error } = await supabaseAdmin()
    .from("reviews")
    .upsert(
      {
        product_slug: slug,
        user_id: user.id,
        order_id: purchase.orderId,
        name: shortName(purchase.name),
        rating,
        body,
        approved: false,
        created_at: new Date().toISOString(),
      },
      { onConflict: "product_slug,user_id" },
    );
  if (error) {
    console.error("Review save failed", error);
    return bad("We could not save your review. Please try again.", 500);
  }
  return NextResponse.json({ ok: true });
}
