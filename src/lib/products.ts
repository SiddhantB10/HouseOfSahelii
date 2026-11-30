import { allCategories, categorySlug, type Category } from "./categories";
import { hasSupabase } from "./config";
import { demoProducts } from "./demo-products";
import { supabasePublic } from "./supabase/server";
import type { Product } from "./types";

const COLUMNS =
  "id, slug, sku, name, description, category, price, mrp, stock, weight_grams, images, active, gst_rate, hsn, variants, sort_order, created_at";

/** Keep search text to letters, numbers and spaces so it is safe inside a filter. */
function cleanQuery(q: string): string {
  return q.replace(/[^\p{L}\p{N} ]/gu, " ").trim().slice(0, 60);
}

export async function listProducts(opts: { q?: string } = {}): Promise<Product[]> {
  const q = opts.q ? cleanQuery(opts.q) : "";
  if (!hasSupabase) {
    return demoProducts.filter(
      (p) => !q || (p.name + " " + p.description).toLowerCase().includes(q.toLowerCase()),
    );
  }
  let query = supabasePublic().from("products").select(COLUMNS).eq("active", true);
  if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
  const { data, error } = await query
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Could not load products: " + error.message);
  return (data ?? []) as Product[];
}

export async function getProduct(slug: string): Promise<Product | null> {
  if (!hasSupabase) return demoProducts.find((p) => p.slug === slug) ?? null;
  const { data, error } = await supabasePublic()
    .from("products")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error("Could not load product: " + error.message);
  return (data as Product | null) ?? null;
}

export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  const wanted = slugs.filter((s) => /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 50);
  if (wanted.length === 0) return [];
  if (!hasSupabase) return demoProducts.filter((p) => wanted.includes(p.slug));
  const { data, error } = await supabasePublic()
    .from("products")
    .select(COLUMNS)
    .in("slug", wanted)
    .eq("active", true);
  if (error) throw new Error("Could not load products: " + error.message);
  return (data ?? []) as Product[];
}

/** Every category (fixed list plus any others in use), with how many products each has. */
export async function listCategories(): Promise<Array<Category & { count: number }>> {
  const all = await listProducts();
  return allCategories(all.map((p) => p.category)).map((c) => ({
    ...c,
    count: all.filter((p) => categorySlug(p.category) === c.slug).length,
  }));
}

/** One category page: the category and its products, or null if there is no such category. */
export async function getCategory(
  slug: string,
): Promise<{ category: Category; products: Product[] } | null> {
  const all = await listProducts();
  const category = allCategories(all.map((p) => p.category)).find((c) => c.slug === slug);
  if (!category) return null;
  return { category, products: all.filter((p) => categorySlug(p.category) === slug) };
}
