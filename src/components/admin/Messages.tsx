"use client";
import type { ContactMessage } from "@/lib/types";
import type { AdminApi } from "./api";
import { Feedback, useLoad } from "./useLoad";

export default function Messages({ api }: { api: AdminApi }) {
  const { data: messages, setData, error, message, busy, run } = useLoad<ContactMessage[]>(() => api.messages(), [api]);

  const toggle = (m: ContactMessage) =>
    run(async () => {
      await api.setHandled(m.id, !m.handled);
      setData((list) => (list ?? []).map((x) => (x.id === m.id ? { ...x, handled: !m.handled } : x)));
    });

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <p className="muted" style={{ margin: 0 }}>Messages from the contact form. Reply by email or phone, then mark them done.</p>
      <Feedback error={error} message={message} />
      {!messages ? (
        <p className="muted">Loading…</p>
      ) : messages.length === 0 ? (
        <p style={{ margin: 0 }}>No messages yet.</p>
      ) : (
        <div className="rows">
          {messages.map((m) => (
            <article className="review" key={m.id} style={{ opacity: m.handled ? 0.65 : 1 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <b>{m.name}</b>
                <a href={`mailto:${m.email}`}>{m.email}</a>
                {m.phone ? <a href={`tel:${m.phone}`}>{m.phone}</a> : null}
                <span className="muted">{new Date(m.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </div>
              <p style={{ margin: "6px 0 8px", whiteSpace: "pre-line" }}>{m.message}</p>
              <button type="button" className="btn light small" disabled={busy} onClick={() => void toggle(m)}>
                {m.handled ? "Mark as new" : "Mark as done"}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
