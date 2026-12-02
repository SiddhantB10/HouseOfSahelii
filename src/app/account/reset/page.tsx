import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { SignIn } from "@/components/AccountBits";
import { ResetPassword } from "@/components/AccountForms";
import { hasSupabase } from "@/lib/config";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

// Opened from the reset link in the email: the link signs the customer in, then they pick a new password.
export default async function ResetPage() {
  const user = hasSupabase ? await currentUser() : null;
  const fromLink = (await cookies()).get("hos_reset")?.value === "1";
  return (
    <main className="view narrow account">
      <header className="hero">
        <h1>Choose a new password</h1>
      </header>
      <section className="sheet glass">
        {user?.email && fromLink ? (
          <ResetPassword email={user.email} />
        ) : user ? (
          // Signed in, but not from a reset email: changing the password asks for the current one
          <div style={{ display: "grid", gap: 14, justifyItems: "start" }}>
            <p style={{ margin: 0 }}>You are signed in. Change your password in Settings, using your current password.</p>
            <Link className="btn" href="/account/settings">
              Go to Settings
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 20 }}>
            <p className="auth-notice" role="status">
              This reset link has expired or was already used. Links work once, for an hour after we send them. Ask for a
              new one below.
            </p>
            <SignIn start="forgot" />
          </div>
        )}
      </section>
    </main>
  );
}
