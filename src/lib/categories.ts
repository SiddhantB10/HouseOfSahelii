// The shop's categories. Each one gets its own page at /shop/<slug>.
// To add a category, add a line here. A product whose category is not in this list
// still gets its own page automatically, with a general description.

export type Category = { slug: string; name: string; blurb: string };

export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const list: Array<[string, string]> = [
  ["Keychains", "Little charms for keys, bags and best friends."],
  ["Jewellery", "Jhumkas, sets and everyday sparkle."],
  ["Diwali decor", "Torans, diyas and everything for a glowing home."],
  ["Christmas decor", "Baubles, wreaths and tree trimmings."],
  ["Crockery", "Cups, plates and serveware for chai and company."],
  ["Cutlery", "Spoons, forks and serving pieces for a pretty table."],
  ["Candles", "Scented and decorative candles for cosy evenings."],
  ["Lights", "Lanterns, fairy lights and lamps."],
  ["Toys", "Playful picks for the little ones."],
  ["Gift sets", "Ready-to-gift boxes and hampers."],
];

export const baseCategories: Category[] = list.map(([name, blurb]) => ({
  slug: categorySlug(name),
  name,
  blurb,
}));

/** The fixed list, plus any other category that products are using. */
export function allCategories(productCategories: string[]): Category[] {
  const out = [...baseCategories];
  for (const name of productCategories) {
    const slug = categorySlug(name);
    if (slug && !out.some((c) => c.slug === slug)) {
      out.push({ slug, name, blurb: `Everything in ${name}.` });
    }
  }
  return out;
}
