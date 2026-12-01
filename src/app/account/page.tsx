import type { Metadata } from "next";
import Link from "next/link";
import { BagCount, SignIn, SignOut } from "@/components/AccountBits";
import AddressBook from "@/components/AddressBook";
import BurnDelete from "@/components/BurnDelete";
import { hasSupabase, inr } from "@/lib/config";
import { adminEmails } from "@/lib/env";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

// Depends on who is signed in, so it is never cached.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account", robots: { index: false } };

type Row = { id: string; order_number: string; total: number; status: string; created_at: string };

function Profile(props: {
  name: string;
  email: string;
  orders: Row[];
  live: boolean;
  isAdmin?: boolean;
}) {
  const counted = props.orders.filter((o) => !["pending", "cancelled", "refunded"].includes(o.status));
  const spent = counted.reduce((sum, o) => sum + o.total, 0);
  return (
    <section className="sheet glass">
      <div className="who">
        <div className="avatar" aria-hidden="true">
          {props.name.charAt(0).toUpperCase()}
        </div>
        <div style={{ minWidth: 0 }}>
          <h2>{props.name}</h2>
          <p>{props.email}</p>
        </div>
      </div>

      <dl className="stats">
        <div>
          <dt>Orders placed</dt>
          <dd>{counted.length}</dd>
        </div>
        <div>
          <dt>In your bag</dt>
          <dd>
            <BagCount />
          </dd>
        </div>
        <div>
          <dt>Spent</dt>
          <dd>{inr(spent)}</dd>
        </div>
      </dl>

      {props.orders.length > 0 ? (
        <div className="rows">
          {props.orders.map((o) => (
            <div className="row" key={o.id}>
              <div>
                <Link href={`/order/${o.id}`} style={{ fontWeight: 500 }}>
                  {o.order_number}
                </Link>
                <div className="muted">
                  {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="price">{inr(o.total)}</div>
                <span className="status">{o.status}</span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div id="settings" className="account-settings">
      {props.live ? <AddressBook /> : null}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link className="btn light small" href="/wishlist">
          Your wishlist
        </Link>
        <Link className="btn light small" href="/track">
          Track an order
        </Link>
      </div>

      {props.live ? (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <SignOut />
          {props.isAdmin ? (
            <Link className="btn light small" href="/admin">
              Store admin
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="danger">
        <h3>Delete your account?</h3>
        <p>
          Your sign-in and saved details go with it. Order records are kept, as tax rules require.
        </p>
        <BurnDelete live={props.live} />
      </div>
      </div>
    </section>
  );
}

export default async function AccountPage() {
  if (!hasSupabase) {
    return (
      <main className="view narrow">
        <Profile name="Priya Sharma" email="priya@example.com · example account" orders={[]} live={false} />
        <p className="note">Demo mode. Nothing is really deleted.</p>
      </main>
    );
  }

  const user = await currentUser();
  if (!user) {
    return (
      <main className="view narrow">
        <header className="hero">
          <h1>Sign in</h1>
        </header>
        <section className="sheet glass">
          <SignIn />
        </section>
      </main>
    );
  }

  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, total, status, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  const email = user.email ?? "";

  return (
    <main className="view narrow">
      <Profile
        name={email.split("@")[0] || "Saheli"}
        email={email}
        orders={(data ?? []) as Row[]}
        live
        isAdmin={adminEmails().includes(email.toLowerCase())}
      />
    </main>
  );
}
