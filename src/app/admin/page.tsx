import type { Metadata } from "next";
import Link from "next/link";
import AdminPanel from "@/components/admin/AdminPanel";
import { hasR2, hasShiprocket, hasSupabaseAdmin, seller } from "@/lib/env";
import { currentAdmin, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Store admin", robots: { index: false } };
export const dynamic = "force-dynamic";

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="view narrow">
      <header className="hero">
        <div className="eyebrow">Store admin</div>
        <h1>{title}</h1>
      </header>
      <section className="sheet glass">{children}</section>
    </main>
  );
}

export default async function AdminPage() {
  // Before the database is connected, show the admin with example data so it can be explored.
  if (hasSupabaseAdmin) {
    const user = await currentUser();
    if (!user) {
      return (
        <Gate title="Please sign in">
          <Link className="btn" href="/account">
            Go to sign in
          </Link>
        </Gate>
      );
    }
    if (!(await currentAdmin())) {
      return (
        <Gate title="Admins only">
          <p style={{ margin: 0 }}>
            {user.email} is not on the admin list. Add it to ADMIN_EMAILS in .env.local and restart the site.
          </p>
        </Gate>
      );
    }
  }

  return (
    <main className="view wide">
      <header className="hero">
        <div className="eyebrow">Store admin</div>
        <h1>Your shop at a glance</h1>
      </header>
      <AdminPanel demo={!hasSupabaseAdmin} canUpload={hasR2} canShip={hasShiprocket} seller={seller()} />
    </main>
  );
}
