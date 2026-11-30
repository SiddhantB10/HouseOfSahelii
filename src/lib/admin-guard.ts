import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "./env";
import { currentAdmin } from "./supabase/server";

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Returns an error response unless the database is set up and the visitor is an admin. */
export async function adminOnly(): Promise<NextResponse | null> {
  if (!hasSupabaseAdmin) return bad("Supabase is not set up.", 503);
  if (!(await currentAdmin())) return bad("Admins only.", 401);
  return null;
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = (await request.json()) as unknown;
    return b && typeof b === "object" ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
