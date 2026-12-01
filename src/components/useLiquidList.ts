"use client";
import { type RefObject, useEffect } from "react";

/**
 * Liquid-glass hold-and-drag for a vertical list of links (the Shop list in the side menu).
 *
 * Hold an item (or, with a mouse, start dragging) and a clear glass lens lifts over it,
 * magnifying the items beneath. Drag up or down and it follows, stretching a little with
 * speed; near the top or bottom of the menu the menu scrolls along. Let go and that page opens.
 *
 * Built so it cannot leave things behind or fight the menu:
 * - one animation loop draws the lens and its magnified copy together, so they never drift;
 * - only the real items are ever looked up, never the copy inside the lens;
 * - on phones a swipe still scrolls the menu; the lens needs a short, still hold first;
 * - a release anywhere, a cancelled touch, or leaving the window always ends the lens;
 * - the copy is removed the moment the lens ends.
 */
export function useLiquidList(
  innerRef: RefObject<HTMLElement | null>,
  lensRef: RefObject<HTMLElement | null>,
  active: boolean,
  pick: (href: string) => void,
) {
  useEffect(() => {
    if (!active) return;
    const inner = innerRef.current;
    const lens = lensRef.current;
    const list = inner?.querySelector<HTMLUListElement>(":scope > ul");
    if (!inner || !lens || !list) return;
    const scroller = inner.closest<HTMLElement>(".side-scroll");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const HOLD_MS = 200;
    const MOVE_PX = 6;
    const MAX_SX = 1.08; // widest the lens ever gets (see frame)

    // Real items only: the copy lives inside the lens, not in `list`
    const items = () => [...list.querySelectorAll<HTMLAnchorElement>(":scope > li > a.side-link")];
    const box = (el: Element) => el.getBoundingClientRect();
    const centreY = (a: HTMLElement) => {
      const r = box(a);
      return r.top - box(inner).top + r.height / 2;
    };
    const nearest = (y: number) =>
      items().reduce((best, a) => (Math.abs(centreY(a) - y) < Math.abs(centreY(best) - y) ? a : best));

    type Drag = {
      id: number;
      touch: boolean;
      startX: number;
      startY: number;
      clientY: number;
      grab: number; // pointer offset from the lens centre at the start
      cy: number; // drawn lens centre (inner coordinates)
      s: number; // drawn swell, 0 = resting size, 1 = full lens
      x: number;
      w: number;
      h: number;
      vel: number;
      lastY: number;
      lastT: number;
      active: boolean;
      hold: number;
      raf: number;
    };
    let d: Drag | null = null;
    let swallowClick = false;
    let hideTimer = 0;

    const frame = () => {
      if (!d || !d.active) return;

      // Near the menu's top or bottom edge, scroll the menu along with the finger
      if (scroller) {
        const sr = box(scroller);
        const edge = 56;
        let step = 0;
        if (d.clientY < sr.top + edge) step = -Math.ceil(((sr.top + edge - d.clientY) / edge) * 10);
        else if (d.clientY > sr.bottom - edge) step = Math.ceil(((d.clientY - (sr.bottom - edge)) / edge) * 10);
        if (step) scroller.scrollTop += step;
      }
      // Measure only after any scrolling, so the lens and its copy use the same positions
      const ir = box(inner);

      const all = items();
      const lo = centreY(all[0]);
      const hi = centreY(all[all.length - 1]);
      const target = Math.min(hi, Math.max(lo, d.clientY - ir.top - d.grab));
      d.cy += (target - d.cy) * (reduced ? 1 : 0.38);
      d.cy = Math.min(hi, Math.max(lo, d.cy));
      d.s += ((reduced ? 0 : 1) - d.s) * 0.3;

      const speed = reduced ? 0 : Math.min(1, Math.abs(d.vel) / 2.2);
      const sx = Math.min(MAX_SX, 1 + d.s * 0.08 - speed * 0.02);
      const sy = 1 + d.s * 0.2 + speed * 0.08;
      const top = d.cy - d.h / 2;
      lens.style.width = d.w + "px";
      lens.style.height = d.h + "px";
      lens.style.transform = `translate(${d.x}px, ${top}px) scale(${sx}, ${sy})`;
      const copy = lens.firstElementChild as HTMLElement | null;
      if (copy) {
        const lr = box(list);
        copy.style.transform = `translate(${lr.left - ir.left - d.x}px, ${lr.top - ir.top - top}px)`;
      }
      const under = nearest(d.cy);
      for (const a of all) a.toggleAttribute("data-under", a === under);
      d.vel *= 0.9;
      d.raf = requestAnimationFrame(frame);
    };

    const lift = () => {
      if (!d || d.active) return;
      d.active = true;
      window.clearTimeout(hideTimer);
      const copy = list.cloneNode(true) as HTMLElement;
      copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      copy.className = "side-lens-list";
      copy.style.width = list.offsetWidth + "px";
      copy.setAttribute("inert", "");
      copy.setAttribute("aria-hidden", "true");
      lens.replaceChildren(copy);
      inner.setAttribute("data-dragging", "");
      inner.setAttribute("data-lens", "");
      try {
        inner.setPointerCapture(d.id);
      } catch {
        // already released
      }
      d.raf = requestAnimationFrame(frame);
    };

    const settle = (go: boolean) => {
      if (!d) return;
      const was = d;
      d = null;
      window.clearTimeout(was.hold);
      cancelAnimationFrame(was.raf);
      if (!was.active) return; // a plain tap: the link does its own thing
      swallowClick = true;
      const target = nearest(was.cy);
      for (const a of items()) a.removeAttribute("data-under");
      // The copy goes at once; the empty glass glides onto the chosen item and fades
      lens.replaceChildren();
      inner.removeAttribute("data-dragging");
      inner.removeAttribute("data-lens");
      lens.style.transform = `translate(${was.x}px, ${centreY(target) - was.h / 2}px) scale(1, 1)`;
      hideTimer = window.setTimeout(() => {
        lens.style.width = "0px";
      }, 300);
      const href = target.getAttribute("href");
      if (go && href) pick(href);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || d) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>("a.side-link");
      if (!a || a.parentElement?.parentElement !== list) return;
      const ir = box(inner);
      const ar = box(a);
      const cy = ar.top - ir.top + ar.height / 2;
      const touch = e.pointerType !== "mouse";
      d = {
        id: e.pointerId,
        touch,
        startX: e.clientX,
        startY: e.clientY,
        clientY: e.clientY,
        grab: e.clientY - ir.top - cy,
        cy,
        s: 0,
        // narrower than the row and centred on it, so even fully swollen and stretched
        // (MAX_SX) the glass stays inside the list and its rounded ends are never clipped
        x: ar.left - ir.left + (ar.width - Math.max(40, (ar.width - 4) / MAX_SX)) / 2,
        w: Math.max(40, (ar.width - 4) / MAX_SX),
        h: ar.height,
        vel: 0,
        lastY: e.clientY,
        lastT: e.timeStamp,
        active: false,
        hold: window.setTimeout(lift, HOLD_MS),
        raf: 0,
      };
    };

    const onMove = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return;
      if (!d.active) {
        const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
        if (moved < MOVE_PX) return;
        if (d.touch) {
          // a finger that moves before the hold is a scroll, not a lens
          window.clearTimeout(d.hold);
          d = null;
          return;
        }
        window.clearTimeout(d.hold);
        lift();
      }
      e.preventDefault();
      const dt = Math.max(1, e.timeStamp - d.lastT);
      d.vel = d.vel * 0.6 + ((e.clientY - d.lastY) / dt) * 0.4;
      d.lastY = e.clientY;
      d.lastT = e.timeStamp;
      d.clientY = e.clientY;
    };

    // Once the lens is up, the finger moves the lens, not the menu
    const onTouchMove = (e: TouchEvent) => {
      if (d?.active) e.preventDefault();
    };
    const onUp = (e: PointerEvent) => {
      if (d && e.pointerId === d.id) settle(true);
    };
    const onCancel = (e: PointerEvent) => {
      if (d && e.pointerId === d.id) settle(false);
    };
    const onBlur = () => settle(false);
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onContext = (e: Event) => {
      if (d) e.preventDefault();
    };
    const onNativeDrag = (e: Event) => e.preventDefault();

    inner.addEventListener("pointerdown", onDown);
    inner.addEventListener("pointermove", onMove);
    inner.addEventListener("touchmove", onTouchMove, { passive: false });
    inner.addEventListener("click", onClick, true);
    inner.addEventListener("contextmenu", onContext);
    inner.addEventListener("dragstart", onNativeDrag);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onBlur);
    return () => {
      inner.removeEventListener("pointerdown", onDown);
      inner.removeEventListener("pointermove", onMove);
      inner.removeEventListener("touchmove", onTouchMove);
      inner.removeEventListener("click", onClick, true);
      inner.removeEventListener("contextmenu", onContext);
      inner.removeEventListener("dragstart", onNativeDrag);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onBlur);
      window.clearTimeout(hideTimer);
      if (d) {
        window.clearTimeout(d.hold);
        cancelAnimationFrame(d.raf);
        d = null;
      }
      // never leave a lens or its copy behind when the menu or list closes
      lens.replaceChildren();
      lens.style.width = "0px";
      inner.removeAttribute("data-dragging");
      inner.removeAttribute("data-lens");
      for (const a of items()) a.removeAttribute("data-under");
    };
  }, [innerRef, lensRef, active, pick]);
}
