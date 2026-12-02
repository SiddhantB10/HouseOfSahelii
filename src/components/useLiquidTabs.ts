"use client";
import { type RefObject, useEffect } from "react";

/**
 * Press-and-drag tab switching for the nav, in liquid glass.
 *
 * Hold a tab (or start dragging) and the dark pill swells into a clear glass lens, larger than
 * the bar, that magnifies the tabs beneath it. Drag sideways and the lens follows your finger,
 * stretching a little with speed. Let go and it settles on the nearest tab, shrinks back into the
 * solid pill, and opens that page. A quick tap is still an ordinary link.
 *
 * The magnification is real content: a copy of the nav sits inside the lens, aligned with the
 * nav below, and the lens's own scale enlarges it around the lens centre.
 */
export function useLiquidTabs(
  navRef: RefObject<HTMLElement | null>,
  pillRef: RefObject<HTMLSpanElement | null>,
  placeRef: RefObject<(() => void) | null>,
  open: (href: string) => void,
) {
  useEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    const lens = pill?.querySelector<HTMLElement>(".nav-lens");
    if (!nav || !pill || !lens) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Touch: press and hold to lift the lens. Mouse: only a real sideways drag lifts it, so an
    // ordinary click, however slow, is always just a click.
    const HOLD_MS = 320;
    const MOVE_PX = { touch: 8, mouse: 12 };

    // only the real tabs, never the copies inside the lens
    const tabs = () => [...nav.querySelectorAll<HTMLAnchorElement>(":scope > a.tab[href]")].filter((t) => t.offsetWidth > 0);
    const centre = (t: HTMLElement) => t.offsetLeft + t.offsetWidth / 2;
    const nearest = (x: number) =>
      tabs().reduce((best, t) => (Math.abs(centre(t) - x) < Math.abs(centre(best) - x) ? t : best));

    type Drag = {
      id: number;
      startX: number;
      grab: number; // pointer offset from the lens centre at the start
      tx: number; // where the finger wants the lens centre (nav coordinates)
      cx: number; // where the lens centre is drawn; eases towards tx every frame
      s: number; // drawn scale; swells from 1 to the lens size
      w: number;
      h: number;
      y: number;
      vel: number;
      lastX: number;
      lastT: number;
      active: boolean;
      hold: number;
      raf: number;
      mouse: boolean;
    };
    let d: Drag | null = null;
    let swallowClick = false;
    let swallowTimer = 0;

    // Keep the lens inside the tabs: never over the brand, never past the last tab
    const clampToTabs = (cx: number, halfWidth: number) => {
      const all = tabs();
      const lo = all[0].offsetLeft - 2 + halfWidth;
      const hi = Math.min(nav.clientWidth - 4, all[all.length - 1].offsetLeft + all[all.length - 1].offsetWidth + 2) - halfWidth;
      return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, cx));
    };

    const paint = () => {
      if (!d) return;
      d.raf = 0;
      const speed = reduced ? 0 : Math.min(1, Math.abs(d.vel) / 2.2);
      const targetS = reduced ? 1 : 1.14 + speed * 0.1; // swells, and stretches a little with speed
      d.s += (targetS - d.s) * (reduced ? 1 : 0.3);
      const sx = d.s;
      const sy = reduced ? 1 : 1 + (d.s - 1) * 2.1 - speed * 0.06;
      // ease towards the finger: the slight trail is the liquid feel
      d.cx += (clampToTabs(d.tx, (d.w * sx) / 2) - d.cx) * (reduced ? 1 : 0.38);
      d.cx = clampToTabs(d.cx, (d.w * sx) / 2);
      const x = d.cx - d.w / 2;
      pill.style.width = d.w + "px";
      pill.style.height = d.h + "px";
      pill.style.setProperty("--pill-x", x + "px");
      pill.style.setProperty("--pill-y", d.y + "px");
      pill.style.setProperty("--pill-sx", String(sx));
      pill.style.setProperty("--pill-sy", String(sy));
      const row = lens.firstElementChild as HTMLElement | null;
      if (row) row.style.transform = `translate(${-x}px, ${-d.y}px)`;
      // the tab under the lens is the one that will open
      const under = nearest(d.cx);
      for (const t of tabs()) t.toggleAttribute("data-under", t === under);
      d.vel *= 0.9;
      // keep drawing while the lens is still catching up with the finger
      if (Math.abs(d.tx - d.cx) > 0.3 || Math.abs(targetS - d.s) > 0.002) schedule();
    };
    const schedule = () => {
      if (d && !d.raf) d.raf = requestAnimationFrame(paint);
    };

    const lift = () => {
      if (!d || d.active) return;
      d.active = true;
      // Copy of the nav (minus the pill) for the lens to magnify
      const row = nav.cloneNode(true) as HTMLElement;
      row.querySelector(".nav-pill")?.remove();
      // the brand keeps its space (it pushes the tabs into place) but is never shown magnified
      row.querySelector<HTMLElement>(".brand")?.style.setProperty("visibility", "hidden");
      row.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      row.removeAttribute("aria-label");
      row.className = "nav nav-lens-row";
      // the nav's inner box, so every tab in the copy lines up with the real one beneath
      row.style.width = nav.clientWidth + "px";
      row.style.height = nav.clientHeight + "px";
      row.setAttribute("inert", "");
      lens.replaceChildren(row);
      nav.setAttribute("data-dragging", "");
      nav.setAttribute("data-lens", "");
      // the glass lens is light, so no tab keeps the cream text meant for the dark pill
      nav.querySelectorAll(":scope > .tab[data-pill]").forEach((t) => t.removeAttribute("data-pill"));
      pill.style.opacity = "1";
      try {
        nav.setPointerCapture(d.id);
      } catch {
        // pointer already released
      }
      schedule();
    };

    const settle = (go: boolean) => {
      if (!d) return;
      const wasActive = d.active;
      window.clearTimeout(d.hold);
      cancelAnimationFrame(d.raf);
      const target = nearest(d.cx);
      d = null;
      if (!wasActive) return; // a plain tap: the link handles it
      // Ignore only the click this release itself may cause; never a later, real click
      swallowClick = true;
      window.clearTimeout(swallowTimer);
      swallowTimer = window.setTimeout(() => (swallowClick = false), 300);
      nav.removeAttribute("data-dragging");
      nav.removeAttribute("data-lens");
      for (const t of tabs()) t.removeAttribute("data-under");
      lens.replaceChildren();
      // Glide into the chosen tab and shrink back to the solid pill (placed by the nav)
      const href = target.getAttribute("href");
      if (go && href && target.getAttribute("aria-current") !== "page") open(href);
      else placeRef.current?.();
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || d) return;
      const tab = (e.target as Element).closest<HTMLElement>("a.tab[href]");
      if (!tab || tab.parentElement !== nav) return;
      const navBox = nav.getBoundingClientRect();
      const px = e.clientX - navBox.left - nav.clientLeft;
      d = {
        id: e.pointerId,
        startX: e.clientX,
        grab: px - centre(tab),
        tx: centre(tab),
        cx: centre(tab),
        s: 1,
        w: tab.offsetWidth,
        h: tab.offsetHeight,
        y: tab.offsetTop,
        vel: 0,
        lastX: e.clientX,
        lastT: e.timeStamp,
        active: false,
        hold: e.pointerType === "mouse" ? 0 : window.setTimeout(lift, HOLD_MS),
        raf: 0,
        mouse: e.pointerType === "mouse",
      };
    };

    const onMove = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return;
      if (!d.active) {
        if (Math.abs(e.clientX - d.startX) < (d.mouse ? MOVE_PX.mouse : MOVE_PX.touch)) return;
        window.clearTimeout(d.hold);
        lift();
      }
      e.preventDefault();
      const navBox = nav.getBoundingClientRect();
      d.tx = e.clientX - navBox.left - nav.clientLeft - d.grab;
      // the lens takes on the size of the tab beneath it, smoothly
      const under = nearest(d.cx);
      d.w += (under.offsetWidth - d.w) * 0.25;
      const dt = Math.max(1, e.timeStamp - d.lastT);
      d.vel = d.vel * 0.6 + ((e.clientX - d.lastX) / dt) * 0.4;
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      schedule();
    };

    const onUp = (e: PointerEvent) => {
      if (d && e.pointerId === d.id) settle(true);
    };
    const onCancel = (e: PointerEvent) => {
      if (d && e.pointerId === d.id) settle(false);
    };
    // Switching apps or windows mid-press puts the pill back where it was
    const onBlur = () => settle(false);
    // After a drag, the release must not also count as a click on whatever tab is underneath
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // Long-press on phones would otherwise open the link menu, and desktop browsers would
    // start dragging the link itself
    const onContext = (e: Event) => {
      if (d) e.preventDefault();
    };
    const onNativeDrag = (e: Event) => e.preventDefault();

    nav.addEventListener("pointerdown", onDown);
    nav.addEventListener("pointermove", onMove);
    // Releases are heard anywhere: a finger lifted outside the nav must still end the press
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onBlur);
    nav.addEventListener("click", onClick, true);
    nav.addEventListener("contextmenu", onContext);
    nav.addEventListener("dragstart", onNativeDrag);
    return () => {
      nav.removeEventListener("dragstart", onNativeDrag);
      nav.removeEventListener("pointerdown", onDown);
      nav.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onBlur);
      nav.removeEventListener("click", onClick, true);
      nav.removeEventListener("contextmenu", onContext);
      if (d) window.clearTimeout(d.hold);
      window.clearTimeout(swallowTimer);
    };
  }, [navRef, pillRef, placeRef, open]);
}
