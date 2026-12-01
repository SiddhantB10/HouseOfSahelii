import type { OrderStatus } from "@/lib/types";

const STEPS: { key: OrderStatus; label: string; text: string }[] = [
  { key: "paid", label: "Confirmed", text: "We have your order." },
  { key: "packed", label: "Packed", text: "Packed and waiting for the courier." },
  { key: "shipped", label: "Shipped", text: "With the courier, on its way to you." },
  { key: "delivered", label: "Delivered", text: "Delivered. We hope you love it." },
];

/** Where an order has reached: a step-by-step timeline with the courier tracking number. */
export default function OrderProgress({ status, placed, awb }: { status: OrderStatus; placed: string; awb: string | null }) {
  const reached = STEPS.findIndex((s) => s.key === status);
  if (reached < 0) return null;
  return (
    <div className="track" id="track">
      <ol className="timeline" aria-label="Order progress">
        {STEPS.map((s, i) => (
          <li key={s.key} data-done={i <= reached ? "" : undefined} aria-current={i === reached ? "step" : undefined}>
            <b>{s.label}</b>
            <span className="muted">
              {i === 0 ? `Placed ${new Date(placed).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}. ` : ""}
              {i === reached ? s.text : i < reached ? (i === 0 ? "" : "Done.") : "Not yet."}
            </span>
          </li>
        ))}
      </ol>
      {awb ? (
        <p style={{ margin: 0 }}>
          Courier tracking number: <b>{awb}</b>{" "}
          <a href={`https://shiprocket.co/tracking/${encodeURIComponent(awb)}`} target="_blank" rel="noopener noreferrer">
            Live courier tracking
          </a>
        </p>
      ) : reached < 2 ? (
        <p className="muted" style={{ margin: 0 }}>
          The courier tracking number shows here once your parcel is shipped.
        </p>
      ) : null}
    </div>
  );
}
