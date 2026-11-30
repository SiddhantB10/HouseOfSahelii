import { NextResponse } from "next/server";
import { quoteBag } from "@/lib/pricing";

// Prices the bag (with an optional coupon) so checkout shows the exact total before paying.
export async function POST(request: Request) {
  let body: { items?: unknown; coupon?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const quote = await quoteBag(body.items, body.coupon);
    if ("error" in quote) return NextResponse.json({ error: quote.error }, { status: quote.status });
    return NextResponse.json(quote);
  } catch (err) {
    console.error("Quote failed", err);
    return NextResponse.json({ error: "Could not price your bag. Please try again." }, { status: 500 });
  }
}
