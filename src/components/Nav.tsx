"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBag } from "./BagProvider";
import { Heart } from "./WishButton";
import { useWishlist } from "./WishlistProvider";

export function Logo({ width = 26 }: { width?: number }) {
  return (
    <svg
      width={width}
      height={(width * 38) / 26}
      viewBox="-10 -24 420 640"
      fill="none"
      stroke="currentColor"
      strokeWidth="26"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 590V260C20 160 120 110 170 70c15-12 25-25 30-50 5 25 15 38 30 50 50 40 150 90 150 190v330z" />
      <text
        x="200"
        y="470"
        textAnchor="middle"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontWeight="600"
        fontSize="330"
        fill="currentColor"
        stroke="none"
      >
        S
      </text>
    </svg>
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
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // The pages scroll inside #scroll, so reset it on every navigation.
  useEffect(() => {
    document.getElementById("scroll")?.scrollTo({ top: 0 });
    setSearching(false);
  }, [pathname]);

  useEffect(() => {
    if (searching) input.current?.focus();
  }, [searching]);

  const current = (prefixes: string[]) =>
    prefixes.some((p) => (p === "/" ? pathname === "/" : pathname.startsWith(p))) ? "page" : undefined;

  return (
    <>
    <nav className="nav glass" aria-label="Main">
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
        onClick={() => setSearching((v) => !v)}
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
        <span className="count" aria-label={`${count} items in bag`}>
          {count}
        </span>
      </Link>
      <Link className="tab" href="/account" aria-current={current(["/account"])}>
        Account
      </Link>
    </nav>
    {searching ? (
      <form
        id="site-search"
        role="search"
        className="search-pop glass"
        onSubmit={(e) => {
          e.preventDefault();
          const term = q.trim();
          if (term) router.push(`/shop?q=${encodeURIComponent(term)}`);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setSearching(false);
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
