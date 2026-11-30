import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { listCategories, listProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

// Tells Google about every public page: home, shop, categories, products and policies.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);
  const fixed = ["", "/shop", "/contact", "/track", "/policies/shipping", "/policies/returns", "/policies/privacy", "/policies/terms", "/policies/grievance"];
  return [
    ...fixed.map((p) => ({ url: base + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.5 })),
    ...categories.filter((c) => c.count > 0).map((c) => ({ url: `${base}/shop/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
  ];
}
