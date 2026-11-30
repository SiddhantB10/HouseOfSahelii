import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/env";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

// Deletes the signed-in customer's login. Their orders stay (user_id becomes empty)
// because sales records must be kept.
export async function POST() {
  if (!hasSupabaseAdmin) return NextResponse.json({ error: "Not set up" }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { error } = await supabaseAdmin().auth.admin.deleteUser(user.id);
  if (error) {
    console.error("Account delete failed", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
