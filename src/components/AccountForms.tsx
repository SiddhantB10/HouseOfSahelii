"use client";
import Link from "next/link";
import PasswordInput, { PasswordRules, passwordOk } from "./PasswordInput";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

/** What a customer keeps on their profile (stored with their login, in Supabase user metadata). */
export type ProfileData = {
  full_name: string;
  phone: string;
  gender: string;
  dob: string;
};

export type Prefs = { whatsapp: boolean; offers: boolean };

const GENDERS = ["Female", "Male", "Other", "Prefer not to say"];

const fmtDate = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "";

/** Personal details: shown as a list, with an Edit button that turns it into a form. */
export function PersonalDetails({ email, initial, live }: { email: string; initial: ProfileData; live: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState<ProfileData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const set = (key: keyof ProfileData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDraft((d) => (d ? { ...d, [key]: e.target.value } : d));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const next = { ...draft, full_name: draft.full_name.trim(), phone: draft.phone.replace(/\D/g, "") };
    if (next.full_name.length < 2) return setError("Please enter your full name.");
    if (next.phone && !/^[6-9]\d{9}$/.test(next.phone)) return setError("Enter a 10 digit Indian mobile number.");
    setBusy(true);
    setError("");
    if (live) {
      const { error: err } = await supabaseBrowser().auth.updateUser({ data: next });
      if (err) {
        setBusy(false);
        return setError("We could not save your details. Please try again.");
      }
    }
    setSaved(next);
    setDraft(null);
    setBusy(false);
    setDone(true);
    router.refresh();
  }

  if (draft) {
    return (
      <form onSubmit={save} style={{ display: "grid", gap: 14 }}>
        <div className="fields">
          <label className="field">
            Full name
            <input required autoComplete="name" value={draft.full_name} onChange={set("full_name")} maxLength={80} />
          </label>
          <label className="field">
            Mobile number
            <input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10 digits" maxLength={14} value={draft.phone} onChange={set("phone")} />
          </label>
          <label className="field">
            Gender
            <select value={draft.gender} onChange={set("gender")}>
              <option value="">Select</option>
              {GENDERS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Date of birth (optional)
            <input type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={draft.dob} onChange={set("dob")} />
          </label>
          <label className="field wide">
            Email
            <input type="email" value={email} readOnly disabled />
          </label>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Your email is how you sign in, so it cannot be changed here.
        </p>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn small" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save details"}
          </button>
          <button className="btn light small" type="button" onClick={() => (setDraft(null), setError(""))}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  const rows: [string, string][] = [
    ["Full name", saved.full_name],
    ["Mobile number", saved.phone ? `+91 ${saved.phone.slice(0, 5)} ${saved.phone.slice(5)}` : ""],
    ["Email", email],
    ["Gender", saved.gender],
    ["Date of birth", fmtDate(saved.dob)],
  ];
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <dl className="details">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd className={v ? undefined : "muted"}>{v || "Not added"}</dd>
          </div>
        ))}
      </dl>
      {done ? (
        <p className="ok" role="status">
          Your details are saved.
        </p>
      ) : null}
      <div>
        <button type="button" className="btn light small" onClick={() => (setDraft({ ...saved }), setDone(false))}>
          Edit details
        </button>
      </div>
    </div>
  );
}

/** Change password: checks the current password first, then sets the new one. */
export function ChangePassword({ email, live }: { email: string; live: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setDone(false);
    if (!passwordOk(next))
      return setError("Your new password needs 8 or more characters, with an uppercase letter, a lowercase letter, a number and a special character.");
    if (next !== again) return setError("The two new passwords do not match.");
    if (next === current) return setError("Choose a password different from your current one.");
    setBusy(true);
    if (live) {
      const sb = supabaseBrowser();
      const check = await sb.auth.signInWithPassword({ email, password: current });
      if (check.error) {
        setBusy(false);
        return setError("Your current password is not right.");
      }
      const { error: err } = await sb.auth.updateUser({ password: next });
      if (err) {
        setBusy(false);
        return setError("We could not change your password. Please try again.");
      }
    }
    setBusy(false);
    setCurrent("");
    setNext("");
    setAgain("");
    setDone(true);
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
      <div className="fields">
        <label className="field wide">
          Current password
          <PasswordInput required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="field">
          New password
          <PasswordInput required autoComplete="new-password" minLength={8} value={next} onChange={(e) => (setNext(e.target.value), setError(""))} />
          <PasswordRules value={next} />
        </label>
        <label className="field">
          New password again
          <PasswordInput required autoComplete="new-password" minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} />
        </label>
      </div>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className="ok" role="status">
          Your password is changed. Use the new one next time you sign in.
        </p>
      ) : null}
      <div>
        <button className="btn small" type="submit" disabled={busy}>
          {busy ? "Changing…" : "Change password"}
        </button>
      </div>
    </form>
  );
}

/** How the store may contact the customer. Saved as soon as a switch is flipped. */
export function Preferences({ initial, live }: { initial: Prefs; live: boolean }) {
  const [prefs, setPrefs] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function flip(key: keyof Prefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setError("");
    if (!live) return;
    setSaving(true);
    const { error: err } = await supabaseBrowser().auth.updateUser({ data: { prefs: next } });
    setSaving(false);
    if (err) {
      setPrefs(prefs);
      setError("We could not save that. Please try again.");
    }
  }

  const items: [keyof Prefs, string, string][] = [
    ["whatsapp", "Order updates on WhatsApp", "Packing, shipping and delivery messages for your orders."],
    ["offers", "Offers and new arrivals by email", "A few emails a month about new pieces and festive offers."],
  ];
  return (
    <div style={{ display: "grid", gap: 4 }}>
      {items.map(([key, label, hint]) => (
        <button key={key} type="button" className="pref" aria-pressed={prefs[key]} disabled={saving} onClick={() => void flip(key)}>
          <span>
            <b>{label}</b>
            <span className="muted">{hint}</span>
          </span>
          <span className="refine-switch" aria-hidden="true" data-on={prefs[key] ? "" : undefined} />
        </button>
      ))}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Signs this login out on every phone and computer, then returns to the sign-in page. */
export function SignOutEverywhere({ live }: { live: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn light small"
      disabled={busy || !live}
      onClick={async () => {
        setBusy(true);
        await supabaseBrowser().auth.signOut({ scope: "global" });
        router.push("/account");
        router.refresh();
      }}
    >
      {busy ? "Signing out…" : "Sign out on all devices"}
    </button>
  );
}

/** Downloads everything the store holds about the customer as one file. */
export function DownloadData({ live }: { live: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      <button
        type="button"
        className="btn light small"
        disabled={busy || !live}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const sb = supabaseBrowser();
            const [{ data: u }, orders, addresses, wishlist] = await Promise.all([
              sb.auth.getUser(),
              sb.from("orders").select("*").order("created_at", { ascending: false }),
              sb.from("addresses").select("*"),
              sb.from("wishlist_items").select("*"),
            ]);
            const user = u.user;
            const file = {
              exported_at: new Date().toISOString(),
              account: { email: user?.email, joined: user?.created_at, ...(user?.user_metadata ?? {}) },
              orders: orders.data ?? [],
              addresses: addresses.data ?? [],
              wishlist: wishlist.data ?? [],
            };
            const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = "house-of-sahelii-my-data.json";
            a.click();
            URL.revokeObjectURL(url);
          } catch {
            setError("We could not prepare your data. Please try again.");
          }
          setBusy(false);
        }}
      >
        {busy ? "Preparing…" : "Download my data"}
      </button>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** After a reset link: choose a new password (the link has already signed the customer in). */
export function ResetPassword({ email }: { email: string }) {
  const router = useRouter();
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!passwordOk(next))
      return setError("Your new password needs 8 or more characters, with an uppercase letter, a lowercase letter, a number and a special character.");
    if (next !== again) return setError("The two passwords do not match.");
    setBusy(true);
    const { error: err } = await supabaseBrowser().auth.updateUser({ password: next });
    setBusy(false);
    if (err) {
      return setError(
        /different|same/i.test(err.message)
          ? "Choose a password different from your old one."
          : "We could not save your new password. Ask for a new reset link and try again.",
      );
    }
    setDone(true);
    router.refresh();
  }

  if (done) {
    return (
      <div style={{ display: "grid", gap: 14, justifyItems: "start" }} aria-live="polite">
        <p className="ok" style={{ margin: 0 }}>
          Your password is changed, and you are signed in.
        </p>
        <Link className="btn" href="/account">
          Go to my account
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
      <p className="muted" style={{ margin: 0 }}>
        For {email}
      </p>
      <label className="field">
        New password
        <PasswordInput required autoFocus autoComplete="new-password" minLength={8} value={next} onChange={(e) => (setNext(e.target.value), setError(""))} />
        <PasswordRules value={next} />
      </label>
      <label className="field">
        New password again
        <PasswordInput required autoComplete="new-password" minLength={8} value={again} onChange={(e) => (setAgain(e.target.value), setError(""))} />
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
