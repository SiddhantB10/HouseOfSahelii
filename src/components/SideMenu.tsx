"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { baseCategories } from "@/lib/categories";
import { useLiquidList } from "./useLiquidList";
import { Logo } from "./Nav";
import { CategoryIcon } from "./ProductArt";

type Item = { href: string; label: string; icon?: React.ReactNode; badge?: number };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Ico = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...stroke}>
    <path d={d} />
  </svg>
);
const icons = {
  all: <Ico d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z" />,
  account: <Ico d="M12 12.2a3.9 3.9 0 1 0 0-7.8 3.9 3.9 0 0 0 0 7.8zM4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />,
  box: <Ico d="M4 7.5 12 3.5l8 4v9l-8 4-8-4zM4 7.5l8 4 8-4M12 11.5v9" />,
  settings: <Ico d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.6 7.6 0 0 1-1.7 1l-.3 2h-4l-.3-2a7.6 7.6 0 0 1-1.7-1l-1.9.7-2-3.4 1.6-1.2a7.4 7.4 0 0 1 0-3l-1.6-1.2 2-3.4 1.9.7a7.6 7.6 0 0 1 1.7-1l.3-2h4l.3 2a7.6 7.6 0 0 1 1.7 1l1.9-.7 2 3.4-1.6 1.2a7.4 7.4 0 0 1 0 3z" />,
  chat: <Ico d="M4 5h16v11H9l-5 4V5z" />,
  doc: <Ico d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" />,
};

type DropProps = {
  id: string;
  title: string;
  items: Item[];
  menuOpen: boolean;
  open: boolean;
  onToggle: () => void;
  here: (href: string) => boolean;
  onClose: () => void;
  pick: (href: string) => void;
  /** The first of the sections kept at the bottom of the menu */
  bottom?: boolean;
};

/**
 * One section of the menu (Shop, Account, Help): a title row with an arrow that opens
 * a list smoothly, with the liquid-glass hold-and-drag lens inside. Folded, its links are
 * hidden from the keyboard and screen readers.
 */
function DropGroup({ id, title, items, menuOpen, open, onToggle, here, onClose, pick, bottom }: DropProps) {
  const inner = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  useLiquidList(inner, lens, menuOpen && open, pick);
  return (
    <section className="side-group" data-bottom={bottom ? "" : undefined}>
      <button type="button" className="side-toggle" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span>{title}</span>
        <svg className="side-chevron" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={2}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div id={id} className="side-drop" data-open={open ? "" : undefined} inert={!open}>
        <div ref={inner} className="side-drop-inner">
          <span ref={lens} className="side-lens" aria-hidden="true" />
          <ul>
            {items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} className="side-link" aria-current={here(it.href) ? "page" : undefined} onClick={onClose}>
                  {it.icon}
                  <span>{it.label}</span>
                  {it.badge ? <span className="side-badge">{it.badge}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * The menu behind the three-line button: a glass panel that slides in from the left with
 * search, every shop category, the customer's account, and help and policies.
 */
export default function SideMenu({ open, onClose, returnFocus }: { open: boolean; onClose: () => void; returnFocus: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [q, setQ] = useState("");
  // Shop starts open, so categories are one tap away; Account and Help stay folded
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ shop: true });
  const toggleGroup = (key: string) => setOpenGroups((g) => ({ ...g, [key]: !g[key] }));
  // Stable, so the drag never restarts when the menu re-renders
  const openFromLens = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (open) return;
    setOpenGroups({ shop: true });
    // the next opening starts at the top, never halfway down from an earlier drag
    panel.current?.querySelector(".side-scroll")?.scrollTo({ top: 0 });
  }, [open]);

  // Close when the page changes
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // While open: focus stays inside, Escape closes, the page behind does not scroll
  useEffect(() => {
    if (!open) return;
    const scroller = document.getElementById("scroll");
    const before = scroller?.style.overflowY ?? "";
    if (scroller) scroller.style.overflowY = "hidden";
    const t = window.setTimeout(() => closeBtn.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        returnFocus();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      // Only what can really take focus: links inside a folded section are inert and skipped
      const f = [...panel.current.querySelectorAll<HTMLElement>("a[href], button, input")].filter(
        (el) => !el.hasAttribute("disabled") && !el.closest("[inert]") && el.offsetParent !== null,
      );
      if (f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      if (scroller) scroller.style.overflowY = before;
    };
  }, [open, onClose, returnFocus]);

  const here = (href: string) => {
    const path = href.split("#")[0];
    if (href.includes("#")) return false;
    // "All products" and "My account" light up only on their own page, not on the pages below them
    return path === "/shop" || path === "/account" ? pathname === path : pathname === path || pathname.startsWith(path + "/");
  };

  const shop: Item[] = [
    { href: "/shop", label: "All products", icon: icons.all },
    ...baseCategories.map((c) => ({
      href: `/shop/${c.slug}`,
      label: c.name,
      icon: (
        <span className="side-cat" aria-hidden="true">
          <CategoryIcon category={c.name} />
        </span>
      ),
    })),
  ];
  const account: Item[] = [
    { href: "/account", label: "My account", icon: icons.account },
    { href: "/account/orders", label: "Orders", icon: icons.box },
    { href: "/account/settings", label: "Settings", icon: icons.settings },
  ];
  const help: Item[] = [
    { href: "/contact", label: "Contact us", icon: icons.chat },
    { href: "/policies/shipping", label: "Shipping", icon: icons.doc },
    { href: "/policies/returns", label: "Returns and refunds", icon: icons.doc },
    { href: "/policies/privacy", label: "Privacy policy", icon: icons.doc },
    { href: "/policies/terms", label: "Terms of service", icon: icons.doc },
    { href: "/policies/grievance", label: "Grievance officer", icon: icons.doc },
  ];

  if (!mounted) return null;
  return createPortal(
    <div className="sidemenu" data-open={open ? "" : undefined} inert={!open} aria-hidden={!open}>
      <div className="sidemenu-scrim" onClick={onClose} />
      <aside ref={panel} className="sidemenu-panel glass" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="side-head">
          <Link href="/" className="side-brand" onClick={onClose}>
            <Logo width={22} />
            <span>House of Sahelii</span>
          </Link>
          <button
            ref={closeBtn}
            type="button"
            className="side-close"
            aria-label="Close menu"
            onClick={() => {
              onClose();
              returnFocus();
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={2}>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <form
          role="search"
          className="side-search"
          onSubmit={(e) => {
            e.preventDefault();
            const term = q.trim();
            if (!term) return;
            onClose();
            router.push(`/shop?q=${encodeURIComponent(term)}`);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={2}>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <label htmlFor="side-q" className="sr-only">
            Search products
          </label>
          <input id="side-q" type="search" placeholder="Search jhumkas, candles, gifts…" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>

        <div className="side-scroll">
          {(
            [
              ["shop", "Shop", shop],
              ["account", "Account", account],
              ["help", "Help", help],
            ] as const
          ).map(([key, title, items]) => (
            <DropGroup
              key={key}
              id={`side-${key}-list`}
              title={title}
              items={items}
              menuOpen={open}
              open={Boolean(openGroups[key])}
              onToggle={() => toggleGroup(key)}
              here={here}
              onClose={onClose}
              pick={openFromLens}
              bottom={key === "account"}
            />
          ))}
        </div>
      </aside>
    </div>,
    document.body,
  );
}
