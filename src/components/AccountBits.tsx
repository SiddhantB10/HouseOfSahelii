"use client";
import Link from "next/link";
import PasswordInput, { PasswordRules, passwordOk } from "./PasswordInput";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

type Mode = "signin" | "signup" | "forgot" | "check-email" | "reset-sent";

const RULES_MSG =
  "Your password needs 8 or more characters, with an uppercase letter, a lowercase letter, a number and a special character.";

/**
 * Sign in, create an account, or reset a forgotten password, in one box. Below each form a short
 * question leads to the other, so a customer is never stuck.
 */
export function SignIn({ start = "signin" }: { start?: "signin" | "signup" | "forgot" }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(start);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const focusNext = useRef<"name" | "email" | "password" | null>(null);

  // After switching views, the cursor waits where the customer types next
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "name") nameRef.current?.focus();
    else if (target === "email") emailRef.current?.focus();
    else if (target === "password") passwordRef.current?.focus();
  }, [mode]);

  const go = (next: Mode, opts: { notice?: string; focus?: "name" | "email" | "password" } = {}) => {
    focusNext.current = opts.focus ?? (next === "signup" ? "name" : "email");
    setError("");
    setNotice(opts.notice ?? "");
    setPassword("");
    setMode(next);
  };

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: err } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(
        /confirm/i.test(err.message)
          ? "Please confirm your email first. Open the link we sent to your inbox."
          : "That email and password do not match. Try again, or reset your password.",
      );
      setBusy(false);
      return;
    }
    router.refresh();
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("Please enter your full name.");
    if (!passwordOk(password)) return setError(RULES_MSG);
    setBusy(true);
    const { data, error: err } = await supabaseBrowser().auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    // An address that already has an account comes back as an error, or as a user with no identities.
    // Take the customer to sign in, with their email already filled in.
    if ((err && /already|registered|exists/i.test(err.message)) || (!err && data.user && data.user.identities?.length === 0)) {
      go("signin", { notice: "An account with this email already exists. Please sign in.", focus: "password" });
      return;
    }
    if (err) {
      return setError(
        err.status === 429
          ? "Too many tries. Please wait a few minutes and try again."
          : /password/i.test(err.message)
            ? RULES_MSG
            : "We could not create your account. Check the email address and try again.",
      );
    }
    if (data.session) {
      router.refresh(); // signed in straight away
      return;
    }
    setMode("check-email");
  }

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: err } = await supabaseBrowser().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/account/reset`,
    });
    setBusy(false);
    if (err && err.status === 429) return setError("Too many tries. Please wait a few minutes and try again.");
    // Same answer whether or not the address has an account, so accounts cannot be discovered here
    setMode("reset-sent");
  }

  if (mode === "check-email" || mode === "reset-sent") {
    const reset = mode === "reset-sent";
    return (
      <div className="auth" aria-live="polite">
        <h2 className="auth-title">Check your inbox</h2>
        <p style={{ margin: 0 }}>
          {reset ? (
            <>
              If <b>{email.trim()}</b> has an account, we sent it a link to choose a new password. The link works once and
              expires in an hour.
            </>
          ) : (
            <>
              We sent a link to <b>{email.trim()}</b>. Open it to confirm your email, and you are signed in.
            </>
          )}
        </p>
        <p className="muted" style={{ margin: 0 }}>
          No email after a few minutes? Check your spam folder.
        </p>
        <div className="auth-switch">
          <span>{reset ? "Remembered it?" : "Confirmed already?"}</span>
          <button type="button" className="btn light" onClick={() => go("signin")}>
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  if (mode === "forgot") {
    return (
      <div className="auth">
        <form onSubmit={sendReset} style={{ display: "grid", gap: 14 }}>
          <h2 className="auth-title">Reset your password</h2>
          <p className="muted" style={{ margin: 0 }}>
            Enter the email you signed up with. We will send you a link to choose a new password.
          </p>
          <label className="field">
            Email
            <input ref={emailRef} required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
        <div className="auth-switch">
          <span>Remembered your password?</span>
          <button type="button" className="btn light" onClick={() => go("signin")}>
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  const signup = mode === "signup";
  return (
    <div className="auth">
      <form onSubmit={signup ? signUp : signIn} style={{ display: "grid", gap: 14 }}>
        <h2 className="auth-title">{signup ? "Create your account" : "Sign in"}</h2>
        {notice ? (
          <p className="auth-notice" role="status">
            {notice}
          </p>
        ) : null}
        {signup ? (
          <label className="field">
            Full name
            <input ref={nameRef} required autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        ) : null}
        <label className="field">
          Email
          <input ref={emailRef} required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <div className="field">
          <span className="field-row">
            <label htmlFor="auth-password">Password</label>
            {signup ? null : (
              <button type="button" className="link forgot-link" onClick={() => go("forgot")}>
                Forgot password?
              </button>
            )}
          </span>
          <PasswordInput
            id="auth-password"
            ref={passwordRef}
            required
            minLength={signup ? 8 : undefined}
            autoComplete={signup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError("");
            }}
          />
          {signup ? <PasswordRules value={password} /> : null}
        </div>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="btn" type="submit" disabled={busy}>
          {busy ? (signup ? "Creating your account…" : "Signing in…") : signup ? "Create account" : "Sign in"}
        </button>
        {signup ? (
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            By creating an account you agree to our <Link href="/policies/terms">terms</Link> and{" "}
            <Link href="/policies/privacy">privacy policy</Link>.
          </p>
        ) : null}
      </form>

      <div className="auth-switch">
        <span>{signup ? "Already have an account?" : "Don\u2019t have an account?"}</span>
        <button type="button" className="btn light" onClick={() => go(signup ? "signin" : "signup")}>
          {signup ? "Sign in" : "Create an account"}
        </button>
      </div>
    </div>
  );
}
