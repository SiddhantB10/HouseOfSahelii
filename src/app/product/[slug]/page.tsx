import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToBag from "@/components/AddToBag";
import ProductArt, { artVariant } from "@/components/ProductArt";
import ProductCard from "@/components/ProductCard";
import Reviews from "@/components/Reviews";
import WishButton from "@/components/WishButton";
import { categorySlug } from "@/lib/categories";
import { hasSupabase, inr, site } from "@/lib/config";
import { siteUrl } from "@/lib/env";
import { getProduct, listProducts } from "@/lib/products";
import { getReviews, hasReviewed, purchaseFor } from "@/lib/reviews";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: product.images[0] ? { images: [product.images[0]] } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [reviews, all, user] = await Promise.all([getReviews(product.slug), listProducts(), currentUser()]);
  const related = all
    .filter((p) => p.slug !== product.slug && categorySlug(p.category) === categorySlug(product.category))
    .slice(0, 4);

  let state: "signin" | "not-bought" | "reviewed" | "can-review" | "offline" = "offline";
  if (hasSupabase) {
    if (!user) state = "signin";
    else if (await hasReviewed(user.id, product.slug)) state = "reviewed";
    else state = (await purchaseFor(user.id, product.slug)) ? "can-review" : "not-bought";
  }

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    category: product.category,
    image: product.images.length ? product.images : undefined,
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl()}/product/${product.slug}`,
    },
    aggregateRating: reviews.length
      ? { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length }
      : undefined,
  };

  return (
    <main className="view">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="split">
        <div style={{ display: "grid", gap: 12 }}>
          <div className={"product-art art-" + artVariant(product.slug)}>
            <div className="art">
              <ProductArt product={product} />
            </div>
          </div>
          {product.images.length > 1 ? (
            <div className="thumbs">
              {product.images.slice(1).map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt={product.name + ", another view"} loading="lazy" />
              ))}
            </div>
          ) : null}
        </div>

        <section className="sheet glass">
          <div style={{ display: "grid", gap: 8 }}>
            <Link className="cat" href={`/shop/${categorySlug(product.category)}`}>
              {product.category}
            </Link>
            <h1 style={{ fontSize: "clamp(32px, 4.5vw, 46px)" }}>{product.name}</h1>
            <p className="total" style={{ margin: 0 }}>
              {product.mrp && product.mrp > product.price ? (
                <s style={{ opacity: 0.55, fontSize: "0.7em", marginRight: 10 }}>{inr(product.mrp)}</s>
              ) : null}
              {inr(product.price)}
            </p>
            <p className="muted" style={{ margin: 0 }}>
              Inclusive of all taxes
              {reviews.length ? ` · ${avg.toFixed(1)}★ from ${reviews.length} review${reviews.length > 1 ? "s" : ""}` : ""}
            </p>
          </div>

          <p style={{ margin: 0, whiteSpace: "pre-line" }}>{product.description}</p>

          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <AddToBag slug={product.slug} price={product.price} stock={product.stock} />
            <WishButton slug={product.slug} name={product.name} className="wish glass" />
          </div>
          {product.stock > 0 && product.stock <= 5 ? (
            <p className="muted" style={{ margin: 0 }}>
              Only {product.stock} left
            </p>
          ) : null}

          <div className="muted" style={{ display: "grid", gap: 4 }}>
            <span>Free shipping on orders of {inr(site.freeShippingMin)} or more.</span>
            <span>
              See our <Link href="/policies/returns">returns policy</Link>.
            </span>
            <span>Product code: {product.sku}</span>
          </div>
        </section>
      </div>

      <Reviews slug={product.slug} reviews={reviews} state={state} />

      {related.length > 0 ? (
        <>
          <header className="hero">
            <h2>More in {product.category}</h2>
          </header>
          <div className="cards">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </>
      ) : null}
    </main>
  );
}
