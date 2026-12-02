import Link from "next/link";
import { CategoryTiles } from "@/components/CategoryNav";
import { CategoryIcon } from "@/components/ProductArt";
import DemoBanner from "@/components/DemoBanner";
import LogoMark3D from "@/components/LogoMark3D";
import ProductCard from "@/components/ProductCard";
import RecentlyViewed from "@/components/RecentlyViewed";
import { categorySlug } from "@/lib/categories";
import { inr, site } from "@/lib/config";
import { fromPrice } from "@/lib/lines";
import { listCategories, listProducts } from "@/lib/products";

// Always fresh: products, prices and stock come straight from the database.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);
  const inStock = products.filter((p) => p.stock > 0);
  const featured = inStock.slice(0, 8);
  const giftsUnder = inStock.filter((p) => fromPrice(p).price < 500).slice(0, 8);
  const shownCategories = categories.filter((c) => c.count > 0);
  const giftSets = categories.find((c) => categorySlug(c.name) === "gift-sets" && c.count > 0);
  // Occasions point at the categories that suit them; a category with nothing in it falls back to the shop
  const hasCat = (slug: string) => categories.some((c) => categorySlug(c.name) === slug && c.count > 0);
  const occasions = [
    { name: "Rakhi", icon: "gift sets", href: hasCat("gift-sets") ? "/shop/gift-sets" : "/shop" },
    { name: "Diwali", icon: "diwali", href: hasCat("diwali-decor") ? "/shop/diwali-decor" : "/shop" },
    { name: "Birthday", icon: "jewellery", href: hasCat("jewellery") ? "/shop/jewellery" : "/shop" },
    { name: "Return gifts", icon: "keychains", href: "/shop?price=under-500#everything" },
  ];

  return (
    <main className="view">
      <header className="hero home-hero">
        <LogoMark3D />
        <h1>
          Gifts and home, <em>for your people.</em>
        </h1>
        <p className="lede">
          Jhumkas, keychains, festive decor and pretty things for the table. Picked with love, packed with care.
        </p>
        <p className="promise">
          Free shipping over {inr(site.freeShippingMin)}
          {site.cod.enabled ? " · Cash on delivery" : ""} · Easy returns
        </p>
        <div className="hero-ctas">
          <Link className="btn" href="/shop">
            Shop everything
          </Link>
          {giftSets ? (
            <Link className="btn light" href={`/shop/${giftSets.slug}`}>
              Ready-to-gift boxes
            </Link>
          ) : null}
        </div>
      </header>

      <section aria-labelledby="occasions" className="home-section">
        <header className="section-head">
          <h2 id="occasions">Shop by occasion</h2>
        </header>
        <nav className="occasions" aria-label="Occasions">
          {occasions.map((o) => (
            <Link key={o.name} href={o.href} className="occasion glass">
              <span className="occasion-icon" aria-hidden="true">
                <CategoryIcon category={o.icon} />
              </span>
              <span>{o.name}</span>
            </Link>
          ))}
        </nav>
      </section>

      <DemoBanner />

      {featured.length > 0 ? (
        <section aria-labelledby="featured" className="home-section">
          <header className="section-head">
            <h2 id="featured">Loved right now</h2>
            <Link href="/shop">See all</Link>
          </header>
          <div className="rail">
            {featured.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : (
        <p className="note">New pieces are on their way. Check back soon.</p>
      )}

      {shownCategories.length > 0 ? (
        <section aria-labelledby="cats" className="home-section">
          <header className="section-head">
            <h2 id="cats">Shop by category</h2>
            <Link href="/shop">All categories</Link>
          </header>
          <CategoryTiles categories={shownCategories} />
        </section>
      ) : null}

      {giftsUnder.length >= 3 ? (
        <section aria-labelledby="under" className="home-section">
          <header className="section-head">
            <h2 id="under">Gifts under {inr(500)}</h2>
            <Link href="/shop?price=under-500#everything">See all</Link>
          </header>
          <div className="rail">
            {giftsUnder.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      <RecentlyViewed title="Pick up where you left off" />
    </main>
  );
}
