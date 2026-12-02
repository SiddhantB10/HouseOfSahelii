"use client";
import Link from "next/link";
import { useState } from "react";
import type { Review } from "@/lib/types";

export function Stars({ rating, size = 18 }: { rating: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
            fill={rating >= n - 0.25 ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

type FormState = "signin" | "not-bought" | "reviewed" | "can-review" | "offline";

function ReviewForm({ slug }: { slug: string }) {
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, rating, body }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save your review.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your review.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="ok" role="status">Thank you. Your review will appear after a quick check.</p>;

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
      <fieldset className="rate">
        <legend>Your rating</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n}>
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
            <span aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path
                  d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
                  fill={n <= rating ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="sr-only">{n} star{n > 1 ? "s" : ""}</span>
          </label>
        ))}
      </fieldset>
      <label className="field">
        Your review
        <textarea rows={4} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
      {error ? <p className="error" role="alert">{error}</p> : null}
      <button className="btn" type="submit" disabled={busy || rating === 0 || body.trim().length < 3}>
        {busy ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}

export default function Reviews({ slug, reviews, state }: { slug: string; reviews: Review[]; state: FormState }) {
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  if (reviews.length === 0 && state !== "can-review") {
    return (
      <p id="reviews" className="note reviews-empty">
        No reviews yet.
        {state === "signin" ? (
          <>
            {" "}
            Bought this? <Link href="/account">Sign in</Link> to review it.
          </>
        ) : null}
      </p>
    );
  }
  return (
    <section id="reviews" className="sheet glass" aria-labelledby="reviews-title">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "8px 16px" }}>
        <h2 id="reviews-title">Reviews</h2>
        {reviews.length > 0 ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Stars rating={avg} />
            <span className="muted">
              {avg.toFixed(1)} from {reviews.length} review{reviews.length > 1 ? "s" : ""}
            </span>
          </span>
        ) : null}
      </div>

      {reviews.length === 0 ? (
        <p style={{ margin: 0 }} className="muted">
          {state === "offline" ? "Reviews from real customers will appear here once the store is live." : "No reviews yet."}
        </p>
      ) : (
        <div className="rows">
          {reviews.map((r) => (
            <article className="review" key={r.id}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <Stars rating={r.rating} size={15} />
                <b>{r.name}</b>
                <span className="muted">
                  Verified buyer ·{" "}
                  {new Date(r.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                </span>
              </div>
              <p style={{ margin: "6px 0 0", whiteSpace: "pre-line" }}>{r.body}</p>
            </article>
          ))}
        </div>
      )}

      {state === "can-review" ? <ReviewForm slug={slug} /> : null}
      {state === "signin" ? (
        <p className="muted" style={{ margin: 0 }}>
          Bought this? <Link href="/account">Sign in</Link> with the email you ordered with to review it.
        </p>
      ) : null}
      {state === "reviewed" ? (
        <p className="muted" style={{ margin: 0 }}>
          Thanks for reviewing this piece. New reviews appear after a quick check.
        </p>
      ) : null}
    </section>
  );
}
