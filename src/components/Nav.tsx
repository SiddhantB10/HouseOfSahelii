"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BAG_ADD_EVENT, WISH_ADD_EVENT } from "./Motion";
import SideMenu from "./SideMenu";
import { useLiquidTabs } from "./useLiquidTabs";
import { useBag } from "./BagProvider";
import { Heart } from "./WishButton";
import { useWishlist } from "./WishlistProvider";

/** The House of Sahelii mark: the rose gold 3D render (brand/logo_build.py), cut out. */
export function Logo({ width = 26 }: { width?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="logo-mark"
      src="/brand/logo-mark.webp"
      width={width}
      height={Math.round((width * 144) / 99)}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}

/** A copy of the nav, minus the pill, for the pill to show in cream. Never focusable or read out. */
function inkRow(nav: HTMLElement): HTMLElement {
  const row = nav.cloneNode(true) as HTMLElement;
  row.querySelector(".nav-pill")?.remove();
  row.querySelector<HTMLElement>(".brand")?.style.setProperty("visibility", "hidden");
  row.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  row.removeAttribute("aria-label");
  row.className = "nav nav-lens-row nav-ink-row";
  row.style.width = nav.clientWidth + "px";
  row.style.height = nav.clientHeight + "px";
  // the real bar is centred with a transform; the copy must sit exactly at the pill's origin
  row.style.transform = "none";
  row.setAttribute("inert", "");
  return row;
}

function SearchIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { count } = useBag();
  const wishCount = useWishlist().slugs.length;
  const [searching, setSearching] = useState(false);
  const [closing, setClosing] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const placeRef = useRef<(() => void) | null>(null);
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setMenu(false), []);
  const focusMenuButton = useCallback(() => menuBtn.current?.focus(), []);
  // The tab the pill is heading to while its page loads, so the pill and the colours move at once
  const pendingRef = useRef<{ href: string; from: string; timer: number; retry: number } | null>(null);
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const aimAt = useCallback(
    (href: string) => {
      if (pendingRef.current) {
        window.clearTimeout(pendingRef.current.timer);
        window.clearTimeout(pendingRef.current.retry);
      }
      // In a burst of fast clicks the router can drop the last one; ask for it once more
      const retry = window.setTimeout(() => {
        if (pendingRef.current?.href === href && pathRef.current !== href) router.push(href);
      }, 1500);
      // Safety net: if the page never arrives, the pill returns to the page you are on
      const timer = window.setTimeout(() => {
        pendingRef.current = null;
        placeRef.current?.();
      }, 6000);
      pendingRef.current = { href, from: pathRef.current, timer, retry };
      placeRef.current?.();
    },
    [router],
  );
  const openTab = useCallback(
    (href: string) => {
      aimAt(href);
      router.push(href);
    },
    [router, aimAt],
  );
  useLiquidTabs(navRef, pill, placeRef, openTab);

  // Search closes with a short exit instead of vanishing.
  const closeSearch = () => {
    if (!searching) return;
    setClosing(true);
    window.setTimeout(() => {
      setSearching(false);
      setClosing(false);
    }, 160);
  };

  // The dark pill glides to the current tab, so a change of page reads as one movement.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const p = pill.current;
    if (!nav || !p) return;
    // While the search bar is open the pill sits on the search icon; otherwise on the current page
    const searchOpen = searching && !closing;
    const place = () => {
      const current = nav.querySelector<HTMLElement>(':scope > .tab[aria-current="page"]');
      const pending = pendingRef.current;
      let tab: HTMLElement | null = current;
      if (pending) {
        const arrived = current?.getAttribute("href") === pending.href;
        // went somewhere without a tab (the home page, a link in the page): forget the old aim
        const elsewhere = pathname !== pending.from && !current;
        if (arrived || elsewhere) {
          window.clearTimeout(pending.timer);
          window.clearTimeout(pending.retry);
          pendingRef.current = null;
        } else {
          tab = nav.querySelector<HTMLElement>(`:scope > a.tab[href="${pending.href}"]`) ?? current;
        }
      }
      if (searchOpen) tab = nav.querySelector<HTMLElement>(':scope > button[aria-controls="site-search"]');
      // a tab hidden at this screen size (Shop on phones) is not somewhere the pill can sit
      if (tab && tab.offsetWidth === 0) tab = null;
      // The text over the pill turns cream; every other tab keeps the normal colour
      for (const t of nav.querySelectorAll<HTMLElement>(":scope > .tab")) t.toggleAttribute("data-pill", t === tab);
      if (!tab) {
        p.style.opacity = "0";
        return;
      }
      p.style.opacity = "1";
      p.style.width = tab.offsetWidth + "px";
      p.style.height = tab.offsetHeight + "px";
      // One animated position (CSS custom properties) moves the pill, and its cream copy of the
      // labels reads the same value in reverse, so the two can never drift apart
      p.style.setProperty("--pill-x", tab.offsetLeft + "px");
      p.style.setProperty("--pill-y", tab.offsetTop + "px");
      p.style.setProperty("--pill-sx", "1");
      p.style.setProperty("--pill-sy", "1");
      p.querySelector<HTMLElement>(".nav-ink")?.replaceChildren(inkRow(nav));
    };
    placeRef.current = place;
    place();
    // Skip the glide on first paint; animate every move after that.
    const id = requestAnimationFrame(() => nav.setAttribute("data-pill-ready", ""));
    window.addEventListener("resize", place);
    void document.fonts?.ready.then(place);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", place);
    };
  }, [pathname, count, wishCount, searching, closing]);

  // A plain click on a tab moves the pill at once, without waiting for the page to load
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>("a.tab[href]");
      if (!a || a.parentElement !== nav) return;
      aimAt(a.getAttribute("href") ?? "");
    };
    nav.addEventListener("click", onClick);
    return () => nav.removeEventListener("click", onClick);
  }, [aimAt]);

  // The bag counter takes a small, warm pulse whenever something goes into the bag.
  useEffect(() => {
    const onAdd = () => {
      const el = countRef.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      el.animate(
        [
          { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(201,150,43,0)" },
          { transform: "scale(1.28)", boxShadow: "0 0 0 6px rgba(201,150,43,.28)", offset: 0.35 },
          { transform: "scale(1)", boxShadow: "0 0 0 10px rgba(201,150,43,0)" },
        ],
        { duration: 520, easing: "cubic-bezier(.16,1,.3,1)" },
      );
    };
    window.addEventListener(BAG_ADD_EVENT, onAdd);
    return () => window.removeEventListener(BAG_ADD_EVENT, onAdd);
  }, []);

  // The wishlist heart catches the flying heart: a pop and a brief rose glow.
  useEffect(() => {
    const onWish = () => {
      const heart = document.querySelector<SVGElement>('nav[aria-label="Main"] > a[href="/wishlist"] svg');
      if (!heart || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      heart.animate(
        [
          { transform: "scale(1)", color: "currentColor", filter: "drop-shadow(0 0 0 rgba(194,24,91,0))" },
          { transform: "scale(1.45)", color: "#C2185B", filter: "drop-shadow(0 0 6px rgba(194,24,91,.55))", offset: 0.35 },
          { transform: "scale(1)", color: "currentColor", filter: "drop-shadow(0 0 0 rgba(194,24,91,0))" },
        ],
        { duration: 560, easing: "cubic-bezier(.16,1,.3,1)" },
      );
    };
    window.addEventListener(WISH_ADD_EVENT, onWish);
    return () => window.removeEventListener(WISH_ADD_EVENT, onWish);
  }, []);

  // The pages scroll inside #scroll, so reset it on every navigation.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView({ block: "start" });
    else document.getElementById("scroll")?.scrollTo({ top: 0 });
    setSearching(false);
    setClosing(false);
  }, [pathname]);

  useEffect(() => {
    if (searching) input.current?.focus();
  }, [searching]);

  const current = (prefixes: string[]) =>
    prefixes.some((p) => (p === "/" ? pathname === "/" : pathname.startsWith(p))) ? "page" : undefined;

  return (
    <>
    <nav ref={navRef} className="nav glass" aria-label="Main" data-searching={searching && !closing ? "" : undefined}>
      <span ref={pill} className="nav-pill" aria-hidden="true">
        <span className="nav-ink" />
        <span className="nav-lens" />
      </span>
      <button
        ref={menuBtn}
        type="button"
        className="menu-btn"
        aria-label={menu ? "Close menu" : "Open menu"}
        aria-expanded={menu}
        aria-haspopup="dialog"
        onClick={() => setMenu((v) => !v)}
      >
        <span className="menu-lines" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
      <Link className="brand" href="/" aria-label="House of Sahelii home">
        <Logo />
        <span>House of Sahelii</span>
      </Link>
      <Link className="tab" href="/shop" aria-current={current(["/shop", "/product"])}>
        Shop
      </Link>
      <button
        type="button"
        className="tab icon-tab"
        aria-label="Search"
        aria-expanded={searching}
        aria-controls="site-search"
        onClick={() => (searching ? closeSearch() : setSearching(true))}
      >
        <SearchIcon />
      </button>
      <Link
        className="tab icon-tab"
        href="/wishlist"
        aria-current={current(["/wishlist"])}
        aria-label={`Wishlist, ${wishCount} saved`}
      >
        <Heart filled={wishCount > 0} size={19} />
      </Link>
      <Link
        className="tab icon-tab bag-tab"
        href="/bag"
        aria-current={current(["/bag", "/checkout"])}
        aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
        {count > 0 ? (
          <span ref={countRef} className="count" aria-hidden="true">
            {count}
          </span>
        ) : null}
      </Link>
      <Link className="tab icon-tab" href="/account" aria-current={current(["/account"])} aria-label="Account">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8.5" r="3.8" />
          <path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />
        </svg>
      </Link>
    </nav>
    <SideMenu open={menu} onClose={closeMenu} returnFocus={focusMenuButton} />
    {searching ? (
      <form
        id="site-search"
        role="search"
        className="search-pop glass"
        data-closing={closing ? "" : undefined}
        onSubmit={(e) => {
          e.preventDefault();
          const term = q.trim();
          if (term) router.push(`/shop?q=${encodeURIComponent(term)}`);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") closeSearch();
        }}
      >
        <SearchIcon />
        <label htmlFor="site-q" className="sr-only">
          Search products
        </label>
        <input
          ref={input}
          id="site-q"
          type="search"
          placeholder="Search for jhumkas, candles, gifts…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit" className="btn small">
          Search
        </button>
      </form>
    ) : null}
    </>
  );
}
