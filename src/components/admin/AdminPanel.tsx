"use client";
import { useMemo, useState } from "react";
import type { Seller } from "@/lib/gst";
import { makeDemoApi, realApi } from "./api";
import Coupons from "./Coupons";
import Dashboard from "./Dashboard";
import Messages from "./Messages";
import Orders from "./Orders";
import Products from "./Products";
import Reviews from "./Reviews";

const TABS = [
  ["dashboard", "Dashboard"],
  ["orders", "Orders"],
  ["products", "Products"],
  ["coupons", "Coupons"],
  ["reviews", "Reviews"],
  ["messages", "Messages"],
] as const;
export type Tab = (typeof TABS)[number][0];

type Props = { demo: boolean; canUpload: boolean; canShip: boolean; seller: Seller };

export default function AdminPanel({ demo, canUpload, canShip, seller }: Props) {
  const api = useMemo(() => (demo ? makeDemoApi() : realApi), [demo]);
  const [tab, setTab] = useState<Tab>("dashboard");

  return (
    <section className="sheet glass admin">
      {demo ? (
        <p className="banner" role="note">
          Demo admin: example orders and products. Try anything; nothing is saved and nothing is sent. Connect
          Supabase (see README) to manage your real store.
        </p>
      ) : null}
      <nav className="admin-tabs" aria-label="Admin sections">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={"btn small" + (tab === key ? "" : " light")}
            aria-current={tab === key ? "page" : undefined}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "dashboard" ? <Dashboard api={api} go={setTab} /> : null}
      {tab === "orders" ? <Orders api={api} canShip={canShip || demo} seller={seller} /> : null}
      {tab === "products" ? <Products api={api} canUpload={canUpload || demo} /> : null}
      {tab === "coupons" ? <Coupons api={api} /> : null}
      {tab === "reviews" ? <Reviews api={api} /> : null}
      {tab === "messages" ? <Messages api={api} /> : null}
    </section>
  );
}
