import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { hasSupabase } from "@/lib/config";
import { supabaseServer } from "@/lib/supabase/server";

// Links in our emails (confirm your email, reset your password) land here. We swap the link's
// code for a login session, then go on to the page the link asked for.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const nextParam = url.searchParams.get("next") ?? "/account";
  // Only ever continue to a page on this site
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/account";

  let ok = false;
  if (hasSupabase) {
    const supabase = await supabaseServer();
    if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }
  // A used or expired reset link goes to the reset page, which explains and offers a new link
  const dest = ok || next === "/account/reset" ? next : "/account";
  const res = NextResponse.redirect(new URL(dest, url.origin));
  // A real reset link opens the choose-a-new-password form for 15 minutes; a plain visit does not
  if (ok && next === "/account/reset") {
    res.cookies.set("hos_reset", "1", {
      maxAge: 15 * 60,
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
      path: "/account/reset",
    });
  }
  return res;
}
