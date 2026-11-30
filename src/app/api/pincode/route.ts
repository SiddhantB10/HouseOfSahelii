import { NextResponse } from "next/server";
import { site } from "@/lib/config";
import { rateLimit } from "@/lib/rate-limit";
import { serviceability } from "@/lib/shiprocket";

type Place = { city: string; state: string } | null;

// India Post's free PIN code directory. Used to fill in city and state, and to spot typos.
const places = new Map<string, Place>();
async function lookupPlace(pincode: string): Promise<Place | undefined> {
  if (places.has(pincode)) return places.get(pincode) ?? null;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return undefined;
    const data = (await res.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{ District?: string; State?: string }> | null;
    }>;
    const office = data?.[0]?.Status === "Success" ? data[0].PostOffice?.[0] : undefined;
    const place = office?.District && office.State ? { city: office.District, state: office.State } : null;
    if (places.size > 2000) places.clear();
    places.set(pincode, place);
    return place;
  } catch {
    return undefined; // directory unreachable: say nothing rather than "not found"
  }
}

// GET /api/pincode?pin=411001&grams=250
// Where is this PIN code, can we deliver there, and roughly when.
export async function GET(request: Request) {
  const limited = rateLimit(request, "pincode", 30, 60);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const pin = (params.get("pin") ?? "").trim();
  const grams = Math.min(20000, Math.max(50, Number(params.get("grams")) || 250));
  if (!/^[1-9]\d{5}$/.test(pin)) return NextResponse.json({ error: "Enter a 6-digit PIN code." }, { status: 400 });

  const [place, courier] = await Promise.all([lookupPlace(pin), serviceability(pin, grams)]);
  if (place === null) return NextResponse.json({ error: "We could not find that PIN code. Please check it." }, { status: 404 });

  return NextResponse.json(
    {
      pin,
      city: place?.city ?? null,
      state: place?.state ?? null,
      deliverable: courier ? courier.deliverable : true,
      cod: site.cod.enabled && (courier ? courier.cod : true),
      // Courier estimate plus a day to pack; otherwise the store's usual range.
      days: courier?.days ? { min: courier.days + 1, max: courier.days + 3 } : site.deliveryDays,
      estimated: !courier,
    },
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
