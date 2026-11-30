import Link from "next/link";
import type { Category } from "@/lib/categories";
import { artVariant, CategoryArt } from "./ProductArt";

type Counted = Category & { count: number };

/** Row of category links. `current` is the slug of the page being viewed, or "all". */
export function CategoryChips({ categories, current }: { categories: Counted[]; current?: string }) {
  return (
    <nav className="chips" aria-label="Categories">
      <Link className="chip" href="/shop" aria-current={current === "all" ? "true" : undefined}>
        All
      </Link>
      {categories.map((c) => (
        <Link
          key={c.slug}
          className="chip"
          href={`/shop/${c.slug}`}
          aria-current={c.slug === current ? "true" : undefined}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}

/** Grid of category tiles with artwork, used on the Shop page. */
export function CategoryTiles({ categories }: { categories: Counted[] }) {
  return (
    <nav className="tiles" aria-label="Shop by category">
      {categories.map((c) => (
        <Link key={c.slug} href={`/shop/${c.slug}`} className={"tile art-" + artVariant(c.slug)}>
          <span className="art" aria-hidden="true">
            <CategoryArt name={c.name} />
          </span>
          <span className="tile-label glass">
            <b>{c.name}</b>
            <small>{c.count === 0 ? "Coming soon" : c.count === 1 ? "1 piece" : `${c.count} pieces`}</small>
          </span>
        </Link>
      ))}
    </nav>
  );
}
