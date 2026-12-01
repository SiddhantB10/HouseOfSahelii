import type { Metadata } from "next";
import Link from "next/link";
import { SignIn, SignOut } from "@/components/AccountBits";
import { PersonalDetails, type ProfileData } from "@/components/AccountForms";
import AddressBook from "@/components/AddressBook";
import { hasSupabase, inr } from "@/lib/config";
import { adminEmails } from "@/lib/env";
import { statusLabel } from "@/lib/order-status";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

// Depends on who is signed in, so it is never cached.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false } };

type Row = Pick<Order, "id" | "order_number" | "total" | "status" | "created_at" | "payment_method">;

const str = (v: unknown) => (typeof v === "string" ? v : "");
const date = (iso: string, month: "short" | "long" = "short") =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month, year: "numeric" });

function MyAccount(props: {
  email: string;
  profile: ProfileData;
  joined: string;
  orders: Row[];
  live: boolean;
  isAdmin?: boolean;
}) {
  const name = props.profile.full_name || props.email.split("@")[0] || "Saheli";
  return (
    <main className="view narrow account">
      <section className="sheet glass">
        <div className="who">
          <div className="avatar" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="who-name">Hello, {name.split(" ")[0]}</h1>
            <p>
              {props.email}
              {props.joined ? ` · Member since ${date(props.joined, "long")}` : null}
            </p>
          </div>
        </div>
        <nav className="account-links" aria-label="Account shortcuts">
          <Link className="btn light small" href="/account/orders">
            Orders
          </Link>
          <Link className="btn light small" href="/wishlist">
            Wishlist
          </Link>
          <Link className="btn light small" href="/account/settings">
            Settings
          </Link>
          {props.isAdmin ? (
            <Link className="btn small" href="/admin">
              Store admin
            </Link>
          ) : null}
        </nav>
      </section>

      <section className="sheet glass" aria-labelledby="details-h">
        <h2 id="details-h">Personal details</h2>
        <PersonalDetails email={props.email} initial={props.profile} live={props.live} />
      </section>

      <section className="sheet glass" aria-labelledby="orders-h">
        <div className="sheet-title">
          <h2 id="orders-h">Recent orders</h2>
          {props.orders.length > 0 ? <Link href="/account/orders">See all</Link> : null}
        </div>
        {props.orders.length > 0 ? (
          <div className="rows">
            {props.orders.slice(0, 3).map((o) => (
              <div className="row" key={o.id}>
                <div>
                  <Link href={`/order/${o.id}`} style={{ fontWeight: 500 }}>
                    {o.order_number}
                  </Link>
                  <div className="muted">{date(o.created_at)}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="price">{inr(o.total)}</div>
                  <span className="status">{statusLabel(o)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
            <p className="muted" style={{ margin: 0 }}>
              No orders yet. When you place one, it shows here with its status.
            </p>
            <Link className="btn small" href="/shop">
              Start shopping
            </Link>
          </div>
        )}
      </section>

      {props.live ? (
        <section className="sheet glass">
          <AddressBook />
        </section>
      ) : null}

      {props.live ? (
        <div className="account-foot">
          <SignOut />
        </div>
      ) : (
        <p className="note">Demo mode. Nothing here is saved.</p>
      )}
    </main>
  );
}

export default async function AccountPage() {
  if (!hasSupabase) {
    return (
      <MyAccount
        email="priya@example.com"
        profile={{ full_name: "Priya Sharma", phone: "9876543210", gender: "Female", dob: "" }}
        joined=""
        orders={[]}
        live={false}
      />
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
    .select("id, order_number, total, status, created_at, payment_method")
    .order("created_at", { ascending: false })
    .limit(50);
  const email = user.email ?? "";
  const m = user.user_metadata ?? {};

  return (
    <MyAccount
      email={email}
      profile={{ full_name: str(m.full_name), phone: str(m.phone), gender: str(m.gender), dob: str(m.dob) }}
      joined={user.created_at}
      orders={(data ?? []) as Row[]}
      live
      isAdmin={adminEmails().includes(email.toLowerCase())}
    />
  );
}
