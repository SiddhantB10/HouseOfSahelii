"use client";
import { useState } from "react";
import { inr } from "@/lib/config";
import type { Coupon } from "@/lib/types";
import type { AdminApi } from "./api";
import { Feedback, useLoad } from "./useLoad";

type Draft = {
  code: string;
  kind: "percent" | "flat";
  value: string;
  min_subtotal: string;
  max_discount: string;
  max_uses: string;
  starts_at: string;
  ends_at: string;
  active: boolean;
  isNew: boolean;
};
const blank: Draft = { code: "", kind: "percent", value: "10", min_subtotal: "0", max_discount: "", max_uses: "", starts_at: "", ends_at: "", active: true, isNew: true };
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

function describe(c: Coupon): string {
  const what = c.kind === "percent" ? `${c.value}% off` : `${inr(c.value)} off`;
  const parts = [what];
  if (c.min_subtotal) parts.push(`orders of ${inr(c.min_subtotal)}+`);
  if (c.kind === "percent" && c.max_discount) parts.push(`max ${inr(c.max_discount)}`);
  return parts.join(", ");
}

export default function Coupons({ api }: { api: AdminApi }) {
  const { data: coupons, setData, error, message, busy, run } = useLoad<Coupon[]>(() => api.coupons(), [api]);
  const [draft, setDraft] = useState<Draft | null>(null);

  const saveRaw = (c: Omit<Coupon, "used_count">, done: string) =>
    run(async () => {
      const saved = await api.saveCoupon(c);
      setData((list) => [saved, ...(list ?? []).filter((x) => x.code !== saved.code)]);
      setDraft(null);
    }, done);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const opt = (s: string) => (s.trim() === "" ? null : Number(s));
    void saveRaw(
      {
        code: draft.code.trim().toUpperCase(),
        kind: draft.kind,
        value: Number(draft.value),
        min_subtotal: Number(draft.min_subtotal || 0),
        max_discount: opt(draft.max_discount),
        max_uses: opt(draft.max_uses),
        starts_at: draft.starts_at ? new Date(draft.starts_at + "T00:00:00+05:30").toISOString() : null,
        ends_at: draft.ends_at ? new Date(draft.ends_at + "T23:59:59+05:30").toISOString() : null,
        active: draft.active,
      },
      "Coupon saved.",
    );
  };

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDraft((d) => (d ? { ...d, [k]: e.target.value } : d));

  if (draft) {
    return (
      <form onSubmit={save} style={{ display: "grid", gap: 16 }}>
        <h2>{draft.isNew ? "New coupon" : `Edit ${draft.code}`}</h2>
        <Feedback error={error} message={message} />
        <div className="fields">
          <label className="field">Code (letters and numbers)<input required disabled={!draft.isNew} value={draft.code} onChange={(e) => setDraft((d) => (d ? { ...d, code: e.target.value.toUpperCase() } : d))} /></label>
          <label className="field">
            Type
            <select value={draft.kind} onChange={set("kind")}>
              <option value="percent">Percent off</option>
              <option value="flat">Rupees off</option>
            </select>
          </label>
          <label className="field">{draft.kind === "percent" ? "Percent off" : "Rupees off"}<input required inputMode="numeric" value={draft.value} onChange={set("value")} /></label>
          <label className="field">Minimum order (rupees)<input inputMode="numeric" value={draft.min_subtotal} onChange={set("min_subtotal")} /></label>
          {draft.kind === "percent" ? (
            <label className="field">Largest discount (rupees, optional)<input inputMode="numeric" value={draft.max_discount} onChange={set("max_discount")} /></label>
          ) : null}
          <label className="field">Total uses allowed (optional)<input inputMode="numeric" value={draft.max_uses} onChange={set("max_uses")} /></label>
          <label className="field">Starts (optional)<input type="date" value={draft.starts_at} onChange={set("starts_at")} /></label>
          <label className="field">Ends (optional)<input type="date" value={draft.ends_at} onChange={set("ends_at")} /></label>
        </div>
        <label className="check">
          <input type="checkbox" checked={draft.active} onChange={(e) => setDraft((d) => (d ? { ...d, active: e.target.checked } : d))} />
          Coupon is switched on
        </label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save coupon"}</button>
          <button className="btn light" type="button" onClick={() => setDraft(null)}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div><button type="button" className="btn small" onClick={() => setDraft({ ...blank })}>New coupon</button></div>
      <Feedback error={error} message={message} />
      {!coupons ? (
        <p className="muted">Loading…</p>
      ) : coupons.length === 0 ? (
        <p style={{ margin: 0 }}>No coupons yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Code</th><th>Offer</th><th>Used</th><th>Dates</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code}>
                  <td><b>{c.code}</b></td>
                  <td>{describe(c)}</td>
                  <td>{c.used_count}{c.max_uses !== null ? ` of ${c.max_uses}` : ""}</td>
                  <td>{c.starts_at || c.ends_at ? `${day(c.starts_at) || "now"} to ${day(c.ends_at) || "no end"}` : "Always"}</td>
                  <td>
                    <button type="button" className={"pill " + (c.active ? "pill-ok" : "pill-wait")} disabled={busy}
                      onClick={() => void saveRaw({ ...c, active: !c.active }, `${c.code} switched ${c.active ? "off" : "on"}.`)}
                      aria-label={`${c.code} is ${c.active ? "on" : "off"}. Switch ${c.active ? "off" : "on"}`}>
                      {c.active ? "On" : "Off"}
                    </button>
                  </td>
                  <td>
                    <button type="button" className="link" onClick={() => setDraft({
                      code: c.code, kind: c.kind, value: String(c.value), min_subtotal: String(c.min_subtotal),
                      max_discount: c.max_discount === null ? "" : String(c.max_discount), max_uses: c.max_uses === null ? "" : String(c.max_uses),
                      starts_at: day(c.starts_at), ends_at: day(c.ends_at), active: c.active, isNew: false,
                    })}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
