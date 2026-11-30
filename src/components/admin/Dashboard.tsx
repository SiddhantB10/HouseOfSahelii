"use client";
import { inr } from "@/lib/config";
import type { Health, Stats } from "@/lib/types";
import type { AdminApi } from "./api";
import type { Tab } from "./AdminPanel";
import { Feedback, useLoad } from "./useLoad";

export default function Dashboard({ api, go }: { api: AdminApi; go: (t: Tab) => void }) {
  const stats = useLoad<Stats>(() => api.stats(), [api]);
  const health = useLoad<Health>(() => api.health(), [api]);
  const s = stats.data;

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <Feedback error={stats.error} message="" />
      {!s ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <dl className="stats stats-4">
            <div><dt>Sales today</dt><dd>{inr(s.revenueToday)}</dd></div>
            <div><dt>Last 7 days</dt><dd>{inr(s.revenue7)}</dd></div>
            <div><dt>Last 30 days</dt><dd>{inr(s.revenue30)}</dd></div>
            <div><dt>Average order (30 days)</dt><dd>{inr(s.avgOrder30)}</dd></div>
          </dl>

          <div className="todo">
            <button type="button" className="chip" onClick={() => go("orders")}>
              <b>{s.toShip}</b> paid order{s.toShip === 1 ? "" : "s"} to pack and ship
            </button>
            <button type="button" className="chip" onClick={() => go("products")}>
              <b>{s.lowStock.length}</b> product{s.lowStock.length === 1 ? "" : "s"} low on stock
            </button>
            <button type="button" className="chip" onClick={() => go("reviews")}>
              <b>{s.pendingReviews}</b> review{s.pendingReviews === 1 ? "" : "s"} to approve
            </button>
            <button type="button" className="chip" onClick={() => go("messages")}>
              <b>{s.newMessages}</b> new message{s.newMessages === 1 ? "" : "s"}
            </button>
          </div>

          <div className="admin-cols">
            <div>
              <h3>Best sellers, last 30 days</h3>
              {s.topProducts.length === 0 ? (
                <p className="muted">No sales yet.</p>
              ) : (
                <table className="data">
                  <thead><tr><th>Product</th><th>Sold</th><th>Sales</th></tr></thead>
                  <tbody>
                    {s.topProducts.map((p) => (
                      <tr key={p.slug}><td>{p.name}</td><td>{p.qty}</td><td>{inr(p.revenue)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div>
              <h3>Low stock</h3>
              {s.lowStock.length === 0 ? (
                <p className="muted">Everything is well stocked.</p>
              ) : (
                <table className="data">
                  <thead><tr><th>Product</th><th>Code</th><th>Left</th></tr></thead>
                  <tbody>
                    {s.lowStock.map((p) => (
                      <tr key={p.slug}><td>{p.name}</td><td>{p.sku}</td><td><b>{p.stock}</b></td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div>
            <h3>Orders by status</h3>
            <div className="chips" style={{ justifyContent: "flex-start" }}>
              {Object.entries(s.byStatus).map(([k, v]) => (
                <span key={k} className="chip">{k}: <b>{v}</b></span>
              ))}
            </div>
          </div>
        </>
      )}

      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h3>Service check</h3>
          <button type="button" className="link" onClick={() => void health.reload()}>Check again</button>
        </div>
        <Feedback error={health.error} message="" />
        {!health.data ? (
          <p className="muted">Checking your services…</p>
        ) : (
          <table className="data">
            <thead><tr><th>Service</th><th>Status</th><th>Details</th></tr></thead>
            <tbody>
              {health.data.map((h) => (
                <tr key={h.service}>
                  <td>{h.service}</td>
                  <td>
                    <span className={"pill " + (h.ok === true ? "pill-ok" : h.ok === false ? "pill-bad" : "pill-wait")}>
                      {h.ok === true ? "Working" : h.ok === false ? "Problem" : h.configured ? "Check" : "Not set up"}
                    </span>
                  </td>
                  <td>{h.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
