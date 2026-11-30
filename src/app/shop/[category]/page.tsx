import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryChips } from "@/components/CategoryNav";
import DemoBanner from "@/components/DemoBanner";
import ProductCard from "@/components/ProductCard";
import ShopControls from "@/components/ShopControls";
import { getCategory, listCategories } from "@/lib/products";
import { readRefine, refine } from "@/lib/refine";

// Always fresh: products, prices and stock come straight from the database.
export const dynamic = "force-dynamic";

type Params = Promise<{ category: string }>;
type Search = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category: slug } = await params;
  const found = await getCategory(slug);
  if (!found) return { title: "Not found" };
  return { title: found.category.name, description: found.category.blurb };
}

// One page per category, e.g. /shop/keychains shows every keychain.
export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { category: slug } = await params;
  const r = readRefine(await searchParams);
  const [found, categories] = await Promise.all([getCategory(slug), listCategories()]);
  if (!found) notFound();
  const { category } = found;
  const products = refine(found.products, r);

  return (
    <main className="view">
      <header className="hero">
        <div className="eyebrow">
          <Link href="/shop" style={{ textDecoration: "none" }}>
            The shop
          </Link>
        </div>
        <h1>{category.name}</h1>
        <p className="lede">{category.blurb}</p>
      </header>

      <DemoBanner />

      <CategoryChips categories={categories} current={category.slug} />

      {found.products.length > 0 ? (
        <>
          <ShopControls count={products.length} />
          {products.length > 0 ? (
            <div className="cards">
              {products.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          ) : (
            <p className="note">Nothing matches those filters. Try clearing them.</p>
          )}
        </>
      ) : (
        <div className="hero">
          <p className="lede">Coming soon. We are still picking the prettiest pieces for this shelf.</p>
          <Link className="btn" href="/shop">
            Browse everything
          </Link>
        </div>
      )}
    </main>
  );
}
