// Sorting and filtering for shop and category pages, driven by the page address
// (e.g. /shop/jewellery?sort=price-asc&price=under-500&stock=1) so filtered pages can be shared.
import { fromPrice } from "./lines";
import type { Product } from "./types";

export const SORTS = [
  { value: "", label: "Featured" },
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export const PRICES = [
  { value: "", label: "Any price", min: 0, max: Infinity },
  { value: "under-500", label: "Under ₹500", min: 0, max: 499 },
  { value: "500-1000", label: "₹500 to ₹1,000", min: 500, max: 1000 },
  { value: "over-1000", label: "Over ₹1,000", min: 1001, max: Infinity },
] as const;

export type Refine = { sort: string; price: string; stock: boolean };

type Search = { [key: string]: string | string[] | undefined };

export function readRefine(params: Search): Refine {
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const sort = one("sort");
  const price = one("price");
  return {
    sort: SORTS.some((s) => s.value === sort) ? sort : "",
    price: PRICES.some((p) => p.value === price) ? price : "",
    stock: one("stock") === "1",
  };
}

/** Products in the list's own order are "Featured" (sort order, then newest). */
export function refine(products: Product[], r: Refine): Product[] {
  const band = PRICES.find((p) => p.value === r.price) ?? PRICES[0];
  const price = (p: Product) => fromPrice(p).price;
  let out = products.filter((p) => price(p) >= band.min && price(p) <= band.max && (!r.stock || p.stock > 0));
  if (r.sort === "price-asc") out = [...out].sort((a, b) => price(a) - price(b));
  if (r.sort === "price-desc") out = [...out].sort((a, b) => price(b) - price(a));
  if (r.sort === "new") out = [...out].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  // Sold-out pieces go last in every order except an explicit price sort.
  if (!r.sort.startsWith("price")) out = [...out.filter((p) => p.stock > 0), ...out.filter((p) => p.stock <= 0)];
  return out;
}
