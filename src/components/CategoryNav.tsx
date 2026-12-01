import Link from "next/link";
import type { Category } from "@/lib/categories";
import { artVariant, CategoryArt } from "./ProductArt";

type Counted = Category & { count: number };

/** Grid of category tiles with artwork, used on the Shop page. */
export function CategoryTiles({ categories }: { categories: Counted[] }) {
  return (
    <nav className="tiles" aria-label="Shop by category">
      {categories.map((c) => (
        <Link key={c.slug} href={`/shop/${c.slug}`} className={"tile glint art-" + artVariant(c.slug)}>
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
