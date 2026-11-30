import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CategoryTiles } from "@/components/CategoryNav";
import DemoBanner from "@/components/DemoBanner";
import ProductCard from "@/components/ProductCard";
import { categorySlug } from "@/lib/categories";
import { listCategories, listProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Shop" };

type Search = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function ShopPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  // Old links like /shop?category=Jewellery go to the category's own page.
  if (typeof params.category === "string" && categorySlug(params.category)) {
    redirect(`/shop/${categorySlug(params.category)}`);
  }
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const [products, categories] = await Promise.all([listProducts({ q }), listCategories()]);

  return (
    <main className="view">
      <header className="hero">
        <div className="eyebrow">The shop</div>
        <h1>{q ? `Results for “${q.slice(0, 40)}”` : "Shop by category"}</h1>
      </header>

      <DemoBanner />

      <form action="/shop" role="search" className="field" style={{ maxWidth: 420, margin: "0 auto", width: "100%" }}>
        <label htmlFor="q" className="sr-only">
          Search products
        </label>
        <input id="q" name="q" type="search" placeholder="Search for gifts, jhumkas, lights…" defaultValue={q} />
      </form>

      {q ? null : <CategoryTiles categories={categories} />}

      {q ? null : (
        <header className="hero">
          <h2>Everything</h2>
        </header>
      )}

      {products.length > 0 ? (
        <div className="cards">
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <p className="note">Nothing matches that yet. Try another word, or pick a category.</p>
      )}
    </main>
  );
}
