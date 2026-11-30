"use client";
import { useState } from "react";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"" | "sent" | "demo">("");
  const [error, setError] = useState("");

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = (await res.json()) as { error?: string; demo?: boolean };
      if (!res.ok) throw new Error(data.error ?? "Could not send your message.");
      setDone(data.demo ? "demo" : "sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="sheet glass">
        <p className="ok" role="status">
          {done === "demo" ? "Demo mode: your message was checked but not sent anywhere." : "Thank you! Your message is on its way to us."}
        </p>
      </section>
    );
  }

  return (
    <form className="sheet glass" onSubmit={submit}>
      <div className="fields">
        <label className="field">
          Your name
          <input required autoComplete="name" value={f.name} onChange={set("name")} />
        </label>
        <label className="field">
          Email
          <input required type="email" autoComplete="email" value={f.email} onChange={set("email")} />
        </label>
        <label className="field wide">
          Phone (optional)
          <input type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} />
        </label>
        <label className="field wide">
          Message
          <textarea required rows={5} maxLength={3000} value={f.message} onChange={set("message")} />
        </label>
        {/* Hidden from people; catches simple spam bots. */}
        <label className="hp" aria-hidden="true">
          Website
          <input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
        </label>
      </div>
      {error ? <p className="error" role="alert">{error}</p> : null}
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
