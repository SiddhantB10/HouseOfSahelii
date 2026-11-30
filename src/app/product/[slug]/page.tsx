import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BuyBox from "@/components/BuyBox";
import DeliveryCheck from "@/components/DeliveryCheck";
import Gallery from "@/components/Gallery";
import ProductCard from "@/components/ProductCard";
import RecentlyViewed, { TrackView } from "@/components/RecentlyViewed";
import Reviews from "@/components/Reviews";
import { categorySlug } from "@/lib/categories";
import { hasSupabase, inr, site } from "@/lib/config";
import { siteUrl } from "@/lib/env";
import { fromPrice, hasVariants, linePrice } from "@/lib/lines";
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
    openGraph: {
      title: product.name,
      description: product.description.slice(0, 200),
      type: "website",
      images: product.images[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [reviews, all, user] = await Promise.all([getReviews(product.slug), listProducts(), currentUser()]);
  // Same category first, then other in-stock pieces, so the row is never empty.
  const others = all.filter((p) => p.slug !== product.slug);
  const sameCat = others.filter((p) => categorySlug(p.category) === categorySlug(product.category));
  const related = [...sameCat, ...others.filter((p) => !sameCat.includes(p) && p.stock > 0)].slice(0, 8);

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
    offers: hasVariants(product)
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: fromPrice(product).price,
          highPrice: Math.max(...product.variants.map((v) => linePrice(product, v))),
          offerCount: product.variants.length,
          availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: `${siteUrl()}/product/${product.slug}`,
        }
      : {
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
      <TrackView slug={product.slug} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/shop/${categorySlug(product.category)}`}>{product.category}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="split">
        <Gallery product={product} />

        <section className="sheet glass">
          <div style={{ display: "grid", gap: 8 }}>
            <Link className="cat" href={`/shop/${categorySlug(product.category)}`}>
              {product.category}
            </Link>
            <h1 style={{ fontSize: "clamp(32px, 4.5vw, 46px)" }}>{product.name}</h1>
            <p className="muted" style={{ margin: 0 }}>
              Inclusive of all taxes
              {reviews.length ? (
                <>
                  {" · "}
                  <a href="#reviews">
                    {avg.toFixed(1)}★ from {reviews.length} review{reviews.length > 1 ? "s" : ""}
                  </a>
                </>
              ) : null}
            </p>
          </div>

          <BuyBox product={product} />

          <p style={{ margin: 0, whiteSpace: "pre-line" }}>{product.description}</p>

          <DeliveryCheck grams={product.weight_grams} />

          <ul className="perks">
            <li>Free shipping on orders of {inr(site.freeShippingMin)} or more</li>
            <li>{site.cod.enabled ? "Cash on delivery available" : "Secure UPI, card and net banking payments"}</li>
            <li>
              Easy <Link href="/policies/returns">returns</Link> on damaged pieces
            </li>
          </ul>
          <p className="muted" style={{ margin: 0 }}>
            Product code: {product.sku}
          </p>
        </section>
      </div>

      <Reviews slug={product.slug} reviews={reviews} state={state} />

      {related.length > 0 ? (
        <section aria-label="You may also like" style={{ display: "grid", gap: 18 }}>
          <header className="hero">
            <h2>{sameCat.length >= 4 ? `More in ${product.category}` : "You may also like"}</h2>
          </header>
          <div className="rail">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      <RecentlyViewed exclude={product.slug} />
    </main>
  );
}
