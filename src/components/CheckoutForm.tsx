"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { codAllowed, inr, shippingFor, site } from "@/lib/config";
import { parseLineKey } from "@/lib/lines";
import type { Customer, PaymentMethod, SavedAddress } from "@/lib/types";
import { useBag } from "./BagProvider";
import { useBagProducts } from "./useBagProducts";

type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (result: RazorpayResult) => void;
  modal: { ondismiss: () => void };
};
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window"));
    document.body.appendChild(s);
  });
}

type Props = { initial: Customer; saved: SavedAddress[]; signedIn: boolean; live: boolean };

/** States and union territories, as customers and the GST invoice expect them. */
const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

export default function CheckoutForm({ initial, saved, signedIn, live }: Props) {
  const router = useRouter();
  const { clear } = useBag();
  const { lines, subtotal, loading } = useBagProducts();
  const [c, setC] = useState<Customer>(initial);
  const [pick, setPick] = useState<string>(saved[0]?.id ?? "new");
  const [saveAddress, setSaveAddress] = useState(signedIn && saved.length === 0);
  const [codeInput, setCodeInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("prepaid");
  const [pinNote, setPinNote] = useState("");

  const bagItems = useMemo(
    () => lines.map((l) => ({ slug: l.product.slug, variant: parseLineKey(l.key).variant, qty: l.qty })),
    [lines],
  );
  const bagKey = JSON.stringify(bagItems);
  const discount = coupon?.discount ?? 0;
  const codOk = codAllowed(subtotal - discount);
  const method: PaymentMethod = payment === "cod" && codOk ? "cod" : "prepaid";
  const codFee = method === "cod" ? site.cod.fee : 0;
  const shipping = shippingFor(subtotal - discount) + codFee;
  const total = subtotal - discount + shipping;

  // Fill in city and state from the PIN code (only fields the customer has not typed).
  const pincode = c.address.pincode;
  useEffect(() => {
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setPinNote("");
      return;
    }
    let cancelled = false;
    fetch(`/api/pincode?pin=${pincode}`)
      .then(async (r) => ({
        ok: r.ok,
        data: (await r.json()) as { city?: string | null; state?: string | null; deliverable?: boolean; error?: string },
      }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) {
          setPinNote(data.error ?? "");
          return;
        }
        setPinNote(data.deliverable === false ? "Our couriers do not deliver to this PIN code yet." : "");
        if (data.city || data.state) {
          setC((prev) => ({
            ...prev,
            address: {
              ...prev.address,
              city: prev.address.city || data.city || "",
              state: prev.address.state || data.state || "",
            },
          }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pincode]);

  async function checkCoupon(code: string): Promise<void> {
    setChecking(true);
    setCouponMsg("");
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: bagItems, coupon: code }),
      });
      const data = (await res.json()) as { error?: string; couponError?: string | null; couponCode?: string | null; discount?: number };
      if (!res.ok) throw new Error(data.error ?? "Could not check that code.");
      if (data.couponError || !data.couponCode) {
        setCoupon(null);
        setCouponMsg(data.couponError ?? "That coupon code is not valid.");
      } else {
        setCoupon({ code: data.couponCode, discount: data.discount ?? 0 });
      }
    } catch (err) {
      setCoupon(null);
      setCouponMsg(err instanceof Error ? err.message : "Could not check that code.");
    } finally {
      setChecking(false);
    }
  }

  // Re-check an applied coupon whenever the bag changes (the discount may change).
  useEffect(() => {
    if (coupon && bagItems.length > 0) void checkCoupon(coupon.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bagKey]);

  const choose = (id: string) => {
    setPick(id);
    const a = saved.find((s) => s.id === id);
    if (a) {
      setC((prev) => ({
        ...prev,
        name: a.name,
        phone: a.phone,
        address: { line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode },
      }));
    } else {
      setC((prev) => ({ ...prev, address: { line1: "", line2: "", city: "", state: "", pincode: "" } }));
      setSaveAddress(signedIn);
    }
  };

  const set = (key: "name" | "email" | "phone") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setC((prev) => ({ ...prev, [key]: e.target.value }));
  const setAddr = (key: keyof Customer["address"]) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setC((prev) => ({ ...prev, address: { ...prev.address, [key]: e.target.value } }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || lines.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: bagItems,
          customer: c,
          coupon: coupon?.code ?? "",
          payment: method,
          saveAddress: signedIn && pick === "new" && saveAddress,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        demo?: boolean;
        orderId?: string;
        orderNumber?: string;
        razorpayOrderId?: string;
        amount?: number;
        keyId?: string;
        total?: number;
        cod?: boolean;
      };
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");

      if (data.demo) {
        clear();
        router.push(`/order/demo?n=${encodeURIComponent(data.orderNumber ?? "")}&t=${data.total ?? 0}${data.cod ? "&cod=1" : ""}`);
        return;
      }

      if (data.cod) {
        clear();
        router.push(`/order/${data.orderId}`);
        return;
      }

      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Could not load the payment window. Please try again.");
      new window.Razorpay({
        key: data.keyId as string,
        amount: data.amount as number,
        currency: "INR",
        name: "House of Sahelii",
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId as string,
        prefill: { name: c.name, email: c.email, contact: c.phone },
        theme: { color: "#4A1230" },
        handler: async (result) => {
          try {
            const verify = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderId: data.orderId, ...result }),
            });
            if (!verify.ok) {
              const v = (await verify.json()) as { error?: string };
              throw new Error(v.error ?? "We could not confirm your payment. Please contact us.");
            }
            clear();
            router.push(`/order/${data.orderId}`);
          } catch (err) {
            setError(err instanceof Error ? err.message : "We could not confirm your payment.");
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  if (loading) return <p className="note">Loading your bag…</p>;
  if (lines.length === 0) {
    return (
      <p style={{ textAlign: "center", margin: 0 }}>
        <Link className="btn" href="/shop">
          Your bag is empty. Browse the shop
        </Link>
      </p>
    );
  }

  return (
    <form className="sheet glass" onSubmit={submit}>
      {!live ? (
        <p className="banner" role="note">
          Demo checkout: no payment is taken and no order is saved. Try the coupon WELCOME10.
        </p>
      ) : null}

      {!signedIn && live ? (
        <p className="muted" style={{ margin: 0 }}>
          Checking out as a guest. <Link href="/account">Sign in</Link> to save addresses and see your orders.
        </p>
      ) : null}

      {saved.length > 0 ? (
        <label className="field">
          Deliver to
          <select value={pick} onChange={(e) => choose(e.target.value)}>
            {saved.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}: {a.line1}, {a.city} {a.pincode}
              </option>
            ))}
            <option value="new">A new address</option>
          </select>
        </label>
      ) : null}

      <div className="fields">
        <label className="field wide">
          Full name
          <input required autoComplete="name" value={c.name} onChange={set("name")} />
        </label>
        <label className="field">
          Email
          <input required type="email" autoComplete="email" value={c.email} onChange={set("email")} />
        </label>
        <label className="field">
          Mobile number
          <input required type="tel" inputMode="numeric" autoComplete="tel" placeholder="10 digits" pattern="(\+?91[ \-]?|0)?[6-9][0-9]{4}[ \-]?[0-9]{5}" title="A 10-digit Indian mobile number" value={c.phone} onChange={set("phone")} />
        </label>
        <label className="field wide">
          Address (house number, street)
          <input required autoComplete="address-line1" value={c.address.line1} onChange={setAddr("line1")} />
        </label>
        <label className="field wide">
          Area or landmark (optional)
          <input autoComplete="address-line2" value={c.address.line2} onChange={setAddr("line2")} />
        </label>
        <label className="field wide">
          PIN code
          <input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" placeholder="6 digits, fills city and state" value={c.address.pincode} onChange={setAddr("pincode")} />
          {pinNote ? <span className="error">{pinNote}</span> : null}
        </label>
        <label className="field">
          City
          <input required autoComplete="address-level2" value={c.address.city} onChange={setAddr("city")} />
        </label>
        <label className="field">
          State
          <select required autoComplete="address-level1" value={c.address.state} onChange={setAddr("state")}>
            <option value="" disabled>
              Choose your state
            </option>
            {/* a state filled from the PIN lookup under another spelling still shows */}
            {c.address.state && !STATES.includes(c.address.state) ? <option>{c.address.state}</option> : null}
            {STATES.map((st) => (
              <option key={st}>{st}</option>
            ))}
          </select>
        </label>
      </div>

      {signedIn && pick === "new" ? (
        <label className="check">
          <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
          Save this address to my account
        </label>
      ) : null}

      <div className="coupon">
        <label className="field" style={{ flex: 1 }}>
          Coupon code
          <input
            value={coupon ? coupon.code : codeInput}
            disabled={Boolean(coupon)}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="e.g. WELCOME10"
            autoComplete="off"
          />
        </label>
        {coupon ? (
          <button type="button" className="btn light small" onClick={() => { setCoupon(null); setCodeInput(""); }}>
            Remove
          </button>
        ) : (
          <button type="button" className="btn light small" disabled={!codeInput.trim() || checking} onClick={() => void checkCoupon(codeInput)}>
            {checking ? "Checking…" : "Apply"}
          </button>
        )}
      </div>
      {couponMsg ? <p className="error" role="alert">{couponMsg}</p> : null}

      <div className="rows">
        {lines.map((l) => (
          <div className="row" key={l.key}>
            <span>
              {l.name} × {l.qty}
            </span>
            <span className="price">{inr(l.price * l.qty)}</span>
          </div>
        ))}
        {coupon ? (
          <div className="row">
            <span>Coupon {coupon.code}</span>
            <span className="price"><span key={discount} className="num-tick">{`−${inr(discount)}`}</span></span>
          </div>
        ) : null}
        <div className="row">
          <span>Shipping</span>
          <span className="price"><span key={shipping - codFee} className="num-tick">{shipping - codFee === 0 ? "Free" : inr(shipping - codFee)}</span></span>
        </div>
        {codFee ? (
          <div className="row">
            <span>Cash on delivery fee</span>
            <span className="price">{inr(codFee)}</span>
          </div>
        ) : null}
        <div className="row">
          <span>Total</span>
          <span className="total"><span key={total} className="num-tick">{inr(total)}</span></span>
        </div>
      </div>

      {site.cod.enabled ? (
        <fieldset className="pay-choice">
          <legend>Payment</legend>
          <label className="pay-option" data-on={method === "prepaid" ? "" : undefined}>
            <input type="radio" name="payment" checked={method === "prepaid"} onChange={() => setPayment("prepaid")} />
            <span>
              <b>Pay online</b>
              <small>UPI, cards, net banking and wallets, by Razorpay</small>
            </span>
          </label>
          <label className="pay-option" data-on={method === "cod" ? "" : undefined} data-disabled={codOk ? undefined : ""}>
            <input type="radio" name="payment" disabled={!codOk} checked={method === "cod"} onChange={() => setPayment("cod")} />
            <span>
              <b>Cash on delivery</b>
              <small>
                {codOk
                  ? `Pay the courier in cash or UPI. ${inr(site.cod.fee)} fee.`
                  : `Available on orders up to ${inr(site.cod.maxOrder)}.`}
              </small>
            </span>
          </label>
        </fieldset>
      ) : null}

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      <p className="assure">
        Sold by {site.name} · Ships in 2 working days · 7-day easy{" "}
        <Link href="/policies/returns">returns</Link> on unused pieces
      </p>

      <button className="btn" type="submit" disabled={busy || checking}>
        {busy
          ? "Please wait…"
          : !live
            ? `Place demo order · ${inr(total)}`
            : method === "cod"
              ? `Place order · pay ${inr(total)} on delivery`
              : `Pay ${inr(total)}`}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        Prices include all taxes. By ordering you agree to our <Link href="/policies/terms">terms</Link> and{" "}
        <Link href="/policies/returns">returns policy</Link>.
      </p>
    </form>
  );
}
