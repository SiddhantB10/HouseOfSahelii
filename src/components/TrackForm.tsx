"use client";
import { useState } from "react";
import { inr } from "@/lib/config";

type Result = {
  order_number: string;
  status: string;
  created_at: string;
  total: number;
  awb: string | null;
  items: Array<{ name: string; qty: number }>;
  city: string;
};

const steps = ["paid", "packed", "shipped", "delivered"];
const labels: Record<string, string> = {
  pending: "Waiting for payment",
  paid: "Order confirmed",
  packed: "Packed",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export default function TrackForm() {
  const [number, setNumber] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number, contact }),
      });
      const data = (await res.json()) as { error?: string; order?: Result };
      if (!res.ok || !data.order) throw new Error(data.error ?? "We could not find that order.");
      setResult(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not find that order.");
    } finally {
      setBusy(false);
    }
  }

  const reached = result ? steps.indexOf(result.status) : -1;

  return (
    <section className="sheet glass">
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
        <div className="fields">
          <label className="field">
            Order number
            <input required value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} placeholder="HOS-261114-7K3Q" autoComplete="off" />
          </label>
          <label className="field">
            Email or phone
            <input required value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="email" />
          </label>
        </div>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Looking…" : "Track order"}</button>
      </form>

      {result ? (
        <div style={{ display: "grid", gap: 14 }} aria-live="polite">
          <div>
            <h2 style={{ fontSize: 26 }}>{labels[result.status] ?? result.status}</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Order {result.order_number}, placed{" "}
              {new Date(result.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, going to {result.city}.
            </p>
          </div>
          {reached >= 0 ? (
            <ol className="progress" aria-label="Order progress">
              {steps.map((s, i) => (
                <li key={s} data-done={i <= reached ? "true" : undefined}>{labels[s]}</li>
              ))}
            </ol>
          ) : null}
          {result.awb ? <p style={{ margin: 0 }}>Courier tracking number (AWB): <b>{result.awb}</b></p> : null}
          <div className="rows">
            {result.items.map((i) => (
              <div className="row" key={i.name}><span>{i.name} × {i.qty}</span></div>
            ))}
            <div className="row"><span>Total paid</span><span className="price">{inr(result.total)}</span></div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
