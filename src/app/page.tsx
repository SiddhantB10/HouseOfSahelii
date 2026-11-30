import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import ProductCard from "@/components/ProductCard";
import { inr, site } from "@/lib/config";
import { listCategories, listProducts } from "@/lib/products";

// Always fresh: products, prices and stock come straight from the database.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);
  const featured = products.slice(0, 6);

  return (
    <main className="view">
      <header className="hero">
        <div className="eyebrow">Gifts &amp; Home</div>
        <h1>
          Little things that make a home feel <em>loved.</em>
        </h1>
      </header>

      <DemoBanner />

      {featured.length > 0 ? (
        <div className="rail">
          {featured.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <p className="note">New pieces are on their way. Check back soon.</p>
      )}

      {categories.length > 0 ? (
        <nav className="chips" aria-label="Shop by category">
          {categories.map((c) => (
            <Link key={c.slug} className="chip" href={`/shop/${c.slug}`}>
              {c.name}
            </Link>
          ))}
          <Link className="chip" href="/shop" aria-current="true">
            Shop everything
          </Link>
        </nav>
      ) : null}

      <p className="note">
        Free shipping on orders of {inr(site.freeShippingMin)} or more. Secure payments by UPI, cards and
        net banking.
      </p>
    </main>
  );
}
