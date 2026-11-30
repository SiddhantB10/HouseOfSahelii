"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useBag } from "./BagProvider";

export function BagCount() {
  const { count } = useBag();
  return <>{count}</>;
}

export function SignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn light small"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await supabaseBrowser().auth.signOut();
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}

export function SignIn() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    const { error: err } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) {
      setError("We could not send the link. Check the address and try again in a minute.");
      setState("idle");
    } else {
      setState("sent");
    }
  }

  if (state === "sent") {
    return (
      <p className="ok" role="status">
        Check your inbox. We sent a sign-in link to {email.trim()}.
      </p>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
      <label className="field">
        Email
        <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={state === "busy"}>
        {state === "busy" ? "Sending…" : "Email me a sign-in link"}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        No password needed. You can also check out as a guest.
      </p>
    </form>
  );
}
