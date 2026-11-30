import { NextResponse } from "next/server";
import { hasSupabase } from "@/lib/config";
import { supabaseServer } from "@/lib/supabase/server";

// The sign-in link in the email lands here; we swap its code for a login session.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (hasSupabase && code) {
    const supabase = await supabaseServer();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL("/account", url.origin));
}
