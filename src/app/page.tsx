import Link from "next/link";
import { CategoryTiles } from "@/components/CategoryNav";
import DemoBanner from "@/components/DemoBanner";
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
  const newest = [...inStock]
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
    .filter((p) => !featured.slice(0, 4).includes(p))
    .slice(0, 8);
  const giftsUnder = inStock.filter((p) => fromPrice(p).price < 500).slice(0, 8);
  const shownCategories = categories.filter((c) => c.count > 0);
  const giftSets = categories.find((c) => categorySlug(c.name) === "gift-sets" && c.count > 0);

  return (
    <main className="view">
      <header className="hero home-hero">
        <div className="eyebrow">Gifts &amp; Home</div>
        <h1>
          Little things that make a home feel <em>loved.</em>
        </h1>
        <p className="lede">
          Jhumkas, keychains, festive decor and pretty things for the table. Picked with love, packed with care.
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

      <ul className="trust glass" aria-label="Why shop with us">
        <li>
          <b>Free shipping</b>
          <span>on orders of {inr(site.freeShippingMin)}+</span>
        </li>
        {site.cod.enabled ? (
          <li>
            <b>Cash on delivery</b>
            <span>pay when it arrives</span>
          </li>
        ) : null}
        <li>
          <b>Secure payments</b>
          <span>UPI, cards, net banking</span>
        </li>
        <li>
          <b>Packed with care</b>
          <span>easy returns if damaged</span>
        </li>
      </ul>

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

      {newest.length >= 3 ? (
        <section aria-labelledby="new" className="home-section">
          <header className="section-head">
            <h2 id="new">Just in</h2>
            <Link href="/shop?sort=new#everything">See all</Link>
          </header>
          <div className="rail">
            {newest.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      <RecentlyViewed title="Pick up where you left off" />

      <section className="story glass">
        <div className="eyebrow">Our story</div>
        <h2>For your saheli, and for you</h2>
        <p className="lede">
          House of Sahelii began with one idea: the little things we give each other say the most. Every piece is chosen
          to make someone smile, whether it is a festival, a birthday or just a Tuesday.
        </p>
        <Link className="btn light" href="/contact">
          Ask us anything
        </Link>
      </section>
    </main>
  );
}
