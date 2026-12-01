import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

// Deletes the signed-in customer's login after checking their password again.
// Their orders stay (user_id becomes empty) because sales records must be kept.
export async function POST(request: Request) {
  // A few tries only, so the password cannot be guessed here.
  const limited = rateLimit(request, "account-delete", 5, 600);
  if (limited) return limited;
  if (!hasSupabaseAdmin) return NextResponse.json({ error: "Not set up" }, { status: 503 });
  const user = await currentUser();
  if (!user?.email) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let password = "";
  try {
    const b = (await request.json()) as { password?: unknown };
    password = typeof b.password === "string" ? b.password : "";
  } catch {
    // no body
  }
  if (!password) return NextResponse.json({ error: "Enter your password." }, { status: 400 });

  // Check the password with a throwaway client, so the visitor's own session is untouched.
  const check = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: wrong } = await check.auth.signInWithPassword({ email: user.email, password });
  if (wrong) return NextResponse.json({ error: "Incorrect password." }, { status: 403 });

  const { error } = await supabaseAdmin().auth.admin.deleteUser(user.id);
  if (error) {
    console.error("Account delete failed", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
