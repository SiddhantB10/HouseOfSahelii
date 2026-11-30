"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { SavedAddress } from "@/lib/types";

type Draft = Omit<SavedAddress, "id" | "is_default"> & { id?: string };
const blank: Draft = { label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

/** Saved delivery addresses for the signed-in customer. Protected by row level security. */
export default function AddressBook() {
  const [list, setList] = useState<SavedAddress[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error: err } = await supabaseBrowser()
      .from("addresses")
      .select("id, label, name, phone, line1, line2, city, state, pincode, is_default")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true });
    if (err) setError("Could not load your addresses.");
    setList((data ?? []) as SavedAddress[]);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(work: () => Promise<{ error: { message: string } | null }>) {
    setBusy(true);
    setError("");
    const { error: err } = await work();
    setBusy(false);
    if (err) {
      setError("That did not save. Check the details and try again.");
      return false;
    }
    await load();
    return true;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const phone = draft.phone.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(phone)) return setError("Please enter a 10-digit Indian mobile number.");
    if (!/^[1-9]\d{5}$/.test(draft.pincode.trim())) return setError("Please enter a 6-digit PIN code.");
    const { data } = await supabaseBrowser().auth.getUser();
    if (!data.user) return setError("Please sign in again.");
    const row = {
      label: draft.label.trim().slice(0, 30) || "Home",
      name: draft.name.trim().slice(0, 80),
      phone,
      line1: draft.line1.trim().slice(0, 120),
      line2: draft.line2.trim().slice(0, 120),
      city: draft.city.trim().slice(0, 60),
      state: draft.state.trim().slice(0, 60),
      pincode: draft.pincode.trim(),
    };
    const table = supabaseBrowser().from("addresses");
    const ok = await run(async () =>
      draft.id
        ? table.update(row).eq("id", draft.id)
        : table.insert({ ...row, user_id: data.user.id, is_default: (list ?? []).length === 0 }),
    );
    if (ok) setDraft(null);
  }

  const makeDefault = (id: string) =>
    run(async () => {
      const table = supabaseBrowser().from("addresses");
      const off = await table.update({ is_default: false }).neq("id", id);
      if (off.error) return off;
      return table.update({ is_default: true }).eq("id", id);
    });

  const remove = (a: SavedAddress) => {
    if (!window.confirm(`Delete the address "${a.label}"?`)) return;
    void run(async () => supabaseBrowser().from("addresses").delete().eq("id", a.id));
  };

  const field = (key: keyof Draft, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={"field" + (wide ? " wide" : "")}>
      {label}
      <input
        {...extra}
        value={(draft?.[key] as string) ?? ""}
        onChange={(e) => setDraft((d) => (d ? { ...d, [key]: e.target.value } : d))}
      />
    </label>
  );

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <h3>Saved addresses</h3>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {list === null ? (
        <p className="muted" style={{ margin: 0 }}>Loading…</p>
      ) : draft ? (
        <form onSubmit={save} style={{ display: "grid", gap: 14 }}>
          <div className="fields">
            {field("label", "Label, e.g. Home or Office")}
            {field("name", "Full name", { required: true, autoComplete: "name" })}
            {field("phone", "Mobile number", { required: true, type: "tel", inputMode: "numeric" })}
            {field("pincode", "PIN code", { required: true, inputMode: "numeric", maxLength: 6 })}
            {field("line1", "Address (house number, street)", { required: true }, true)}
            {field("line2", "Area or landmark (optional)", {}, true)}
            {field("city", "City", { required: true })}
            {field("state", "State", { required: true })}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn small" type="submit" disabled={busy}>{busy ? "Saving…" : "Save address"}</button>
            <button className="btn light small" type="button" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          {list.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>No saved addresses yet. Add one here or tick "Save this address" at checkout.</p>
          ) : (
            <div className="rows">
              {list.map((a) => (
                <div className="row" key={a.id} style={{ alignItems: "flex-start" }}>
                  <div style={{ minWidth: 0 }}>
                    <b>{a.label}</b> {a.is_default ? <span className="status">Default</span> : null}
                    <div className="muted">
                      {a.name}, {a.phone}
                      <br />
                      {[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button type="button" className="link" onClick={() => setDraft({ ...a })}>Edit</button>
                    {!a.is_default ? (
                      <button type="button" className="link" disabled={busy} onClick={() => void makeDefault(a.id)}>Make default</button>
                    ) : null}
                    <button type="button" className="link" disabled={busy} onClick={() => remove(a)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div>
            <button type="button" className="btn light small" onClick={() => setDraft({ ...blank })}>Add an address</button>
          </div>
        </>
      )}
    </div>
  );
}
