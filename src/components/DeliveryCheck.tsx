"use client";
import { useEffect, useState } from "react";

type Answer = {
  city: string | null;
  state: string | null;
  deliverable: boolean;
  cod: boolean;
  days: { min: number; max: number };
};

const KEY = "hos-pin";

function byDate(days: number): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/** "Check delivery" box on product pages. Remembers the last PIN code in this browser. */
export default function DeliveryCheck({ grams }: { grams: number }) {
  const [pin, setPin] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function check(value: string) {
    if (!/^[1-9]\d{5}$/.test(value)) {
      setError("Enter a 6-digit PIN code.");
      setAnswer(null);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/pincode?pin=${value}&grams=${grams}`);
      const data = (await res.json()) as Answer & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not check that PIN code.");
      setAnswer(data);
      try {
        localStorage.setItem(KEY, value);
      } catch {
        // Storage blocked: fine, it just will not be remembered.
      }
    } catch (err) {
      setAnswer(null);
      setError(err instanceof Error ? err.message : "Could not check that PIN code.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && /^[1-9]\d{5}$/.test(saved)) {
        setPin(saved);
        void check(saved);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="delivery">
      <form
        className="delivery-form"
        onSubmit={(e) => {
          e.preventDefault();
          void check(pin);
        }}
      >
        <label htmlFor="pin" className="sr-only">
          Delivery PIN code
        </label>
        <input
          id="pin"
          inputMode="numeric"
          maxLength={6}
          autoComplete="postal-code"
          placeholder="Enter PIN code"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        />
        <button type="submit" className="link" disabled={busy}>
          {busy ? "Checking…" : "Check"}
        </button>
      </form>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : answer ? (
        <p className="muted" role="status" style={{ margin: 0 }}>
          {answer.deliverable ? (
            <>
              Delivery to {answer.city ? <b>{answer.city}</b> : pin} by{" "}
              <b>{byDate(answer.days.max)}</b>
              {answer.cod ? " · Cash on delivery available" : " · Prepaid only"}
            </>
          ) : (
            <>Sorry, our couriers do not deliver to {pin} yet.</>
          )}
        </p>
      ) : null}
    </div>
  );
}
