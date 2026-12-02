"use client";
import { useState } from "react";

type Props = Omit<React.ComponentProps<"input">, "type">;

/** A password box with an eye button on the right that shows or hides what was typed. */
export default function PasswordInput(props: Props) {
  const [show, setShow] = useState(false);
  return (
    <span className="pw-field">
      <input {...props} type={show ? "text" : "password"} />
      <button
        type="button"
        className="pw-eye"
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        onClick={() => setShow((v) => !v)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
          <circle cx="12" cy="12" r="3" />
          {show ? null : <path d="M4 20 20 4" />}
        </svg>
      </button>
    </span>
  );
}

/** The rules every new password must meet. */
export const PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { label: "One uppercase letter (A to Z)", test: (pw) => /[A-Z]/.test(pw) },
  { label: "One lowercase letter (a to z)", test: (pw) => /[a-z]/.test(pw) },
  { label: "One number (0 to 9)", test: (pw) => /[0-9]/.test(pw) },
  { label: "One special character, like @ # $ ! or &", test: (pw) => /[^A-Za-z0-9\s]/.test(pw) },
];

export const passwordOk = (pw: string) => PASSWORD_RULES.every((r) => r.test(pw));

/** A live checklist under a new-password box: each rule ticks as soon as it is met. */
export function PasswordRules({ value }: { value: string }) {
  return (
    <ul className="pw-rules" aria-label="Password rules">
      {PASSWORD_RULES.map((r) => {
        const met = r.test(value);
        return (
          <li key={r.label} data-met={met ? "" : undefined}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {met ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <circle cx="12" cy="12" r="7" />}
            </svg>
            <span>{r.label}</span>
            <span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
