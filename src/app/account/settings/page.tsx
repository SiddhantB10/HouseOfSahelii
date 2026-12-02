import type { Metadata } from "next";
import Link from "next/link";
import { SignIn } from "@/components/AccountBits";
import { ChangePassword, DownloadData, Preferences, SignOutEverywhere, type Prefs } from "@/components/AccountForms";
import SettingsSections, { DeleteAccount, type Section } from "@/components/SettingsSections";
import { hasSupabase } from "@/lib/config";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account settings", robots: { index: false } };

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

function Settings({ email, prefs, live }: { email: string; prefs: Prefs; live: boolean }) {
  const sections: Section[] = [
    {
      key: "password",
      title: "Password",
      summary: "Change the password you sign in with",
      icon: <Icon d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2" />,
      content: (
        <>
          <p className="muted" style={{ margin: 0 }}>
            You sign in as {email}.
          </p>
          <ChangePassword email={email} live={live} />
        </>
      ),
    },
    {
      key: "notifications",
      title: "Notifications",
      summary: "Order updates on WhatsApp, offers by email",
      icon: <Icon d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16zM10 20.5a2 2 0 0 0 4 0" />,
      content: (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Choose how we keep in touch. Emails about an order you placed always come through.
          </p>
          <Preferences initial={prefs} live={live} />
        </>
      ),
    },
    {
      key: "privacy",
      title: "Privacy and devices",
      summary: "Download your data, sign out everywhere",
      icon: <Icon d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />,
      content: (
        <>
          <div className="setting-row">
            <div>
              <b>Your data</b>
              <p className="muted">A copy of your details, addresses, wishlist and orders in one file.</p>
            </div>
            <DownloadData live={live} />
          </div>
          <div className="setting-row">
            <div>
              <b>Signed in somewhere else?</b>
              <p className="muted">Sign out on every phone and computer, including this one.</p>
            </div>
            <SignOutEverywhere live={live} />
          </div>
        </>
      ),
    },
    {
      key: "delete",
      title: "Delete account",
      summary: "Permanently remove your account and details",
      icon: <Icon d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />,
      danger: true,
      content: <DeleteAccount live={live} />,
    },
  ];

  return (
    <main className="view narrow account">
      <header className="hero">
        <Link href="/account" className="back-link">
          ← My account
        </Link>
        <h1>Settings</h1>
      </header>
      <SettingsSections sections={sections} />
      {!live ? <p className="note">Demo mode. Nothing here is saved.</p> : null}
    </main>
  );
}

export default async function SettingsPage() {
  if (!hasSupabase) return <Settings email="priya@example.com" prefs={{ whatsapp: true, offers: false }} live={false} />;

  const user = await currentUser();
  if (!user) {
    return (
      <main className="view narrow">
        <header className="hero">
          <h1>Your account</h1>
        </header>
        <section className="sheet glass">
          <SignIn />
        </section>
      </main>
    );
  }
  const p = (user.user_metadata?.prefs ?? {}) as Partial<Prefs>;
  return (
    <Settings email={user.email ?? ""} prefs={{ whatsapp: p.whatsapp ?? true, offers: p.offers ?? false }} live />
  );
}
