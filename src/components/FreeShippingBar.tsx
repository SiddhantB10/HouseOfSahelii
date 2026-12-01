import { inr, site } from "@/lib/config";

/** "Add ₹X more for free shipping", with a progress bar. */
export default function FreeShippingBar({ amount }: { amount: number }) {
  const need = site.freeShippingMin - amount;
  const pct = Math.max(0, Math.min(100, (amount / site.freeShippingMin) * 100));
  return (
    <div className="ship-bar" role="status">
      <span>
        {need > 0 ? (
          <>
            Add <b>{inr(need)}</b> more for free shipping
          </>
        ) : (
          <>You get free shipping</>
        )}
      </span>
      <span className="ship-track" aria-hidden="true">
        <span style={{ transform: `scaleX(${pct / 100})` }} />
      </span>
    </div>
  );
}
