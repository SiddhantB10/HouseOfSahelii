"use client";
import { useState } from "react";
import BurnDelete from "./BurnDelete";

export type Section = {
  key: string;
  title: string;
  summary: string;
  icon: React.ReactNode;
  danger?: boolean;
  content: React.ReactNode;
};

const chevron = (
  <svg className="set-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/**
 * Settings as a list of rows. A row opens its panel on click, one at a time. When a panel
 * closes its contents start fresh, so a half-typed password never stays on screen.
 */
export default function SettingsSections({ sections }: { sections: Section[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [round, setRound] = useState<Record<string, number>>({});
  const toggle = (key: string) => {
    if (open) setRound((r) => ({ ...r, [open]: (r[open] ?? 0) + 1 }));
    setOpen(open === key ? null : key);
  };
  return (
    <div className="set-list">
      {sections.map((s) => {
        const isOpen = open === s.key;
        return (
          <section key={s.key} className="set-item glass" data-danger={s.danger ? "" : undefined} data-open={isOpen ? "" : undefined}>
            <button type="button" className="set-row" aria-expanded={isOpen} aria-controls={`set-${s.key}`} onClick={() => toggle(s.key)}>
              <span className="set-icon" aria-hidden="true">
                {s.icon}
              </span>
              <span className="set-text">
                <b>{s.title}</b>
                <span>{s.summary}</span>
              </span>
              {chevron}
            </button>
            <div id={`set-${s.key}`} className="set-panel" inert={!isOpen}>
              <div className="set-panel-inner">
                <div key={round[s.key] ?? 0} className="set-panel-body">
                  {s.content}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** The last step: a warning, the password, then hold to delete. A wrong password deletes nothing. */
export function DeleteAccount({ live }: { live: boolean }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  return (
    <div className="danger delete-step">
      <div className="warn-box" role="note">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 2.5 20h19L12 3z" />
          <path d="M12 10v4.5M12 17.5v.01" />
        </svg>
        <div>
          <b>This cannot be undone.</b>
          <p>
            Your sign-in, personal details, saved addresses and wishlist are removed for good. Order records are kept, as
            tax rules require.
          </p>
        </div>
      </div>
      <label className="field" style={{ width: "100%" }}>
        Enter your password to confirm
        <input
          type={show ? "text" : "password"}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show password
      </label>
      <BurnDelete live={live} getPassword={() => password} />
    </div>
  );
}
