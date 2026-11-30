// A simple per-visitor request limit, kept in memory.
// On Cloudflare each server instance keeps its own count, so this slows down scripts and
// guessing; it is not a hard wall. For a hard limit, add a Cloudflare rate limiting rule
// (Security > WAF > Rate limiting rules) on /api/*.
import { NextResponse } from "next/server";

const hits = new Map<string, number[]>();

function clientIp(request: Request): string {
  const h = request.headers;
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/**
 * Returns a 429 response when this visitor has made more than `max` requests to `bucket`
 * in the last `windowSeconds`, otherwise null.
 */
export function rateLimit(request: Request, bucket: string, max: number, windowSeconds: number): NextResponse | null {
  const now = Date.now();
  const key = bucket + ":" + clientIp(request);
  const since = now - windowSeconds * 1000;
  const list = (hits.get(key) ?? []).filter((t) => t > since);
  list.push(now);
  hits.set(key, list);

  // Keep memory bounded.
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v[v.length - 1] <= since) hits.delete(k);
    }
  }

  if (list.length > max) {
    return NextResponse.json(
      { error: "Too many tries in a short time. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(windowSeconds) } },
    );
  }
  return null;
}
