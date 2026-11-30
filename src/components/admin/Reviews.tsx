"use client";
import type { Review } from "@/lib/types";
import { Stars } from "../Reviews";
import type { AdminApi } from "./api";
import { Feedback, useLoad } from "./useLoad";

export default function Reviews({ api }: { api: AdminApi }) {
  const { data: reviews, setData, error, message, busy, run } = useLoad<Review[]>(() => api.reviews(), [api]);

  const approve = (r: Review, approved: boolean) =>
    run(async () => {
      await api.setReview(r.id, approved);
      setData((list) => (list ?? []).map((x) => (x.id === r.id ? { ...x, approved } : x)));
    }, approved ? "Review is now shown on the product page." : "Review hidden.");

  const remove = (r: Review) => {
    if (!window.confirm("Delete this review for good?")) return;
    void run(async () => {
      await api.deleteReview(r.id);
      setData((list) => (list ?? []).filter((x) => x.id !== r.id));
    }, "Review deleted.");
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <p className="muted" style={{ margin: 0 }}>
        Only customers who bought a product can review it. New reviews wait here until you approve them.
      </p>
      <Feedback error={error} message={message} />
      {!reviews ? (
        <p className="muted">Loading…</p>
      ) : reviews.length === 0 ? (
        <p style={{ margin: 0 }}>No reviews yet.</p>
      ) : (
        <div className="rows">
          {reviews.map((r) => (
            <article className="review" key={r.id}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <Stars rating={r.rating} size={15} />
                <b>{r.name}</b>
                <span className="muted">on {r.product_slug}</span>
                <span className={"pill " + (r.approved ? "pill-ok" : "pill-wait")}>{r.approved ? "Shown" : "Waiting"}</span>
              </div>
              <p style={{ margin: "6px 0 8px", whiteSpace: "pre-line" }}>{r.body}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn small" disabled={busy} onClick={() => void approve(r, !r.approved)}>
                  {r.approved ? "Hide" : "Approve"}
                </button>
                <button type="button" className="btn light small" disabled={busy} onClick={() => remove(r)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
