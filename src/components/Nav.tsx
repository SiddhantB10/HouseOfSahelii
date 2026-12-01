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
  const openTab = useCallback((href: string) => router.push(href), [router]);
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
    const place = () => {
      const tab = nav.querySelector<HTMLElement>(':scope > .tab[aria-current="page"]');
      if (!tab) {
        p.style.opacity = "0";
        return;
      }
      p.style.opacity = "1";
      p.style.width = tab.offsetWidth + "px";
      p.style.height = tab.offsetHeight + "px";
      p.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px) scale(1, 1)`;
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
  }, [pathname, count, wishCount]);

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
      const heart = document.querySelector<SVGElement>('.nav > a[href="/wishlist"] svg');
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
    <nav ref={navRef} className="nav glass glint" aria-label="Main">
      <span ref={pill} className="nav-pill" aria-hidden="true">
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
      <Link className="tab" href="/bag" aria-current={current(["/bag", "/checkout"])}>
        Bag
        <span ref={countRef} className="count" aria-label={`${count} items in bag`}>
          {count}
        </span>
      </Link>
      <Link className="tab account-tab" href="/account" aria-current={current(["/account"])} aria-label="Account">
        {/* Phones show the icon so the whole nav fits; wider screens show the word */}
        <svg className="tab-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8.5" r="3.8" />
          <path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />
        </svg>
        <span className="tab-label">Account</span>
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
