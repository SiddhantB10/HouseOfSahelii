import type { Metadata } from "next";
import Link from "next/link";
import { SignIn } from "@/components/AccountBits";
import { hasSupabase, inr } from "@/lib/config";
import { statusLabel, statusText } from "@/lib/order-status";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

type Row = Pick<Order, "id" | "order_number" | "total" | "status" | "created_at" | "items" | "payment_method" | "awb">;
type Tab = "current" | "past" | "returns";

const TABS: { key: Tab; label: string; empty: string }[] = [
  { key: "current", label: "Current", empty: "Nothing on its way right now." },
  { key: "past", label: "Past", empty: "Delivered and cancelled orders show here." },
  { key: "returns", label: "Returns", empty: "No returns or refunds. Changed your mind about something? You can return it within 7 days of delivery." },
];

const tabOf = (s: Order["status"]): Tab =>
  s === "paid" || s === "packed" || s === "shipped" ? "current" : s === "refunded" ? "returns" : "past";

const RETURN_DAYS = 7;
const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Example orders for demo mode, so the page can be seen before the store is live. */
function demoOrders(): Row[] {
  const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  const item = (name: string, qty: number, price: number) => ({ slug: "", name, qty, price, weight_grams: 0 });
  return [
    { id: "demo-1", order_number: "HOS-261128-K2QF", total: 1398, status: "shipped", created_at: ago(2), items: [item("Chandbali Jhumkas", 1, 899), item("Marigold Toran", 1, 499)], payment_method: "online", awb: "DEMOAWB1001" },
    { id: "demo-2", order_number: "HOS-261130-P7ZA", total: 298, status: "paid", created_at: ago(0), items: [item("Dil Jharokha Keychain", 1, 249)], payment_method: "cod", awb: null },
    { id: "demo-3", order_number: "HOS-261121-M4XD", total: 1299, status: "delivered", created_at: ago(9), items: [item("Gulabi Chai Cup Set", 1, 1299)], payment_method: "online", awb: "DEMOAWB0907" },
    { id: "demo-4", order_number: "HOS-261102-B8RT", total: 399, status: "refunded", created_at: ago(28), items: [item("Golden Bauble Set", 1, 399)], payment_method: "online", awb: null },
    { id: "demo-5", order_number: "HOS-261018-H3NE", total: 749, status: "cancelled", created_at: ago(43), items: [item("Jharokha Lantern", 1, 749)], payment_method: "online", awb: null },
  ] as Row[];
}

function OrderCard({ o, demo }: { o: Row; demo: boolean }) {
  const tab = tabOf(o.status);
  const names = o.items.map((i) => (i.qty > 1 ? `${i.name} × ${i.qty}` : i.name));
  const href = demo ? "/track" : `/order/${o.id}`;
  // Delivered recently: a return is still possible. Order dates stand in for the delivery date.
  const canReturn = o.status === "delivered" && Date.now() - new Date(o.created_at).getTime() < (RETURN_DAYS + 10) * 864e5;
  return (
    <article className="order-card">
      <div className="order-card-head">
        <div style={{ minWidth: 0 }}>
          <Link href={href} className="order-no">
            {o.order_number}
          </Link>
          <div className="muted">
            Placed {date(o.created_at)} · {o.payment_method === "cod" ? "Cash on delivery" : "Paid online"}
          </div>
        </div>
        <span className="status" data-tone={tab}>
          {statusLabel(o)}
        </span>
      </div>
      <p className="order-items">{names.join(", ")}</p>
      <p className="muted" style={{ margin: 0 }}>
        {statusText(o, inr)}
      </p>
      <div className="order-card-foot">
        <span className="price">{inr(o.total)}</span>
        <div className="order-actions">
          {tab === "current" ? (
            <Link className="btn small" href={demo ? href : `${href}#track`}>
              Track order
            </Link>
          ) : null}
          <Link className={"btn small" + (tab === "current" ? " light" : "")} href={href}>
            View order
          </Link>
          {canReturn ? (
            <Link className="btn light small" href="/policies/returns">
              Return an item
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function Orders({ orders, tab, demo }: { orders: Row[]; tab: Tab; demo: boolean }) {
  const counts = Object.fromEntries(TABS.map((t) => [t.key, orders.filter((o) => tabOf(o.status) === t.key).length])) as Record<Tab, number>;
  const shown = orders.filter((o) => tabOf(o.status) === tab);
  const info = TABS.find((t) => t.key === tab)!;
  return (
    <main className="view narrow account">
      <header className="hero">
        <Link href="/account" className="back-link">
          ← My account
        </Link>
        <h1>Your orders</h1>
      </header>

      <nav className="order-tabs glass" aria-label="Order groups">
        {TABS.map((t) => (
          <Link key={t.key} href={`/account/orders?tab=${t.key}`} aria-current={t.key === tab ? "page" : undefined} scroll={false}>
            {t.label}
            {counts[t.key] ? <span className="order-tab-count">{counts[t.key]}</span> : null}
          </Link>
        ))}
      </nav>

      <section className="sheet glass order-list" aria-label={`${info.label} orders`}>
        {shown.length ? (
          shown.map((o) => <OrderCard key={o.id} o={o} demo={demo} />)
        ) : (
          <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
            <p className="muted" style={{ margin: 0 }}>
              {info.empty}
            </p>
            {tab === "returns" ? (
              <Link className="btn light small" href="/policies/returns">
                Read the returns policy
              </Link>
            ) : (
              <Link className="btn small" href="/shop">
                Start shopping
              </Link>
            )}
          </div>
        )}
      </section>

      {tab === "returns" && shown.length ? (
        <p className="note">
          Refunds reach your account 5 to 7 working days after we receive the return. <Link href="/contact">Questions? Write to us.</Link>
        </p>
      ) : null}
      {demo ? <p className="note">Demo mode. These are example orders.</p> : null}
    </main>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const q = await searchParams;
  const tab: Tab = q.tab === "past" || q.tab === "returns" ? q.tab : "current";

  if (!hasSupabase) return <Orders orders={demoOrders()} tab={tab} demo />;

  const user = await currentUser();
  if (!user) {
    return (
      <main className="view narrow">
        <header className="hero">
          <h1>Sign in to see your orders</h1>
        </header>
        <section className="sheet glass">
          <SignIn />
        </section>
        <p className="note">
          Ordered as a guest? <Link href="/track">Track it with your order number.</Link>
        </p>
      </main>
    );
  }

  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, total, status, created_at, items, payment_method, awb")
    .neq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(200);
  return <Orders orders={(data ?? []) as Row[]} tab={tab} demo={false} />;
}
