"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Fired by the bag whenever something is added. Detail: { qty } (new total in the bag). */
export const BAG_ADD_EVENT = "hos:bag-add";
/** Fired when a saved heart has landed on the wishlist icon in the nav. */
export const WISH_ADD_EVENT = "hos:wish-add";

type Note = { id: number; kind: "bag" | "wish"; leaving: boolean };
const NOTES = {
  bag: { text: "Added to your bag", href: "/bag", link: "View bag" },
  wish: { text: "Saved to your wishlist", href: "/wishlist", link: "View wishlist" },
} as const;

/**
 * Site-wide motion that is not tied to one component:
 *  - Glass glint: glass surfaces you can act on (`.glint`) catch a soft light that follows the
 *    pointer, the way real glass does. Mouse and trackpad only; one listener for the page.
 *  - Notes: a small glass note confirms every add to the bag or wishlist and offers the way there.
 */
export default function Motion() {
  const pathname = usePathname();
  const [toast, setToast] = useState<Note | null>(null);
  const timers = useRef<number[]>([]);

  // Glass glint
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    let target: HTMLElement | null = null;
    let x = 0;
    let y = 0;
    const paint = () => {
      raf = 0;
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty("--gx", `${x - r.left}px`);
      target.style.setProperty("--gy", `${y - r.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      target = (e.target as Element | null)?.closest<HTMLElement>(".glint") ?? null;
      x = e.clientX;
      y = e.clientY;
      if (target && !raf) raf = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // "Added to bag" note
  useEffect(() => {
    const clear = () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
    const show = (kind: Note["kind"]) => {
      clear();
      setToast({ id: Date.now(), kind, leaving: false });
      timers.current.push(window.setTimeout(() => setToast((t) => (t ? { ...t, leaving: true } : t)), 2400));
      timers.current.push(window.setTimeout(() => setToast(null), 2400 + 200));
    };
    const onBag = () => show("bag");
    const onWish = () => show("wish");
    window.addEventListener(BAG_ADD_EVENT, onBag);
    window.addEventListener(WISH_ADD_EVENT, onWish);
    return () => {
      window.removeEventListener(BAG_ADD_EVENT, onBag);
      window.removeEventListener(WISH_ADD_EVENT, onWish);
      clear();
    };
  }, []);

  // No bag note on pages that already show the bag.
  const hide = toast?.kind === "bag" && (pathname.startsWith("/bag") || pathname.startsWith("/checkout"));
  const note = toast ? NOTES[toast.kind] : null;

  return (
    <div className="toast-region" aria-live="polite">
      {toast && note && !hide ? (
        <div key={toast.id} className="toast glass" data-leaving={toast.leaving ? "" : undefined}>
          {toast.kind === "bag" ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.2 4.2L19 7" />
            </svg>
          ) : null}
          {toast.kind === "wish" ? (
            <svg className="toast-heart" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 20.5c-5.5-3.8-9-7.2-9-11A4.6 4.6 0 0 1 7.6 5c1.8 0 3.3.9 4.4 2.4C13.1 5.9 14.6 5 16.4 5A4.6 4.6 0 0 1 21 9.5c0 3.8-3.5 7.2-9 11z" />
            </svg>
          ) : null}
          <span>{note.text}</span>
          <Link href={note.href} className="toast-link">
            {note.link}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
