import type { Product } from "./types";

// Example products shown in demo mode (before Supabase is connected).
// The same list is in supabase/seed.sql.
const rows: Array<[string, string, string, string, string, number, number | null, number, number]> = [
  ["dil-jharokha-keychain", "HOS-KEY-0001", "Dil Jharokha Keychain", "A little arch-and-heart keychain for keys, bags and best friends.", "Keychains", 249, null, 25, 60],
  ["chandbali-jhumkas", "HOS-JWL-0001", "Chandbali Jhumkas", "Gold-tone chandbali jhumkas with pearl drops.", "Jewellery", 899, 1099, 12, 90],
  ["gulabi-chai-cup-set", "HOS-CRK-0001", "Gulabi Chai Cup Set", "A set of blush-pink chai cups for slow evenings.", "Crockery", 1299, null, 8, 900],
  ["marigold-toran", "HOS-DIW-0001", "Marigold Toran", "A reusable marigold door toran for festive welcomes.", "Diwali decor", 499, null, 20, 250],
  ["golden-bauble-set", "HOS-XMS-0001", "Golden Bauble Set", "Six shatter-resistant baubles in gold and blush.", "Christmas decor", 399, 499, 30, 300],
  ["jharokha-lantern", "HOS-LGT-0001", "Jharokha Lantern", "A cut-work metal lantern for tealights. No wiring.", "Lights", 749, null, 10, 450],
  ["saheli-gift-box", "HOS-GFT-0001", "Saheli Gift Box", "A ready-to-gift box with a keychain, earrings and a note card.", "Gift sets", 999, null, 15, 400],
  ["pearl-hair-pins", "HOS-JWL-0002", "Pearl Hair Pins", "A pair of pearl hair pins for festive hair.", "Jewellery", 299, null, 18, 40],
  ["rose-oud-candle", "HOS-CND-0001", "Rose Oud Candle", "A soy-blend scented candle in a blush glass jar.", "Candles", 449, null, 14, 350],
  ["golden-dessert-spoons", "HOS-CUT-0001", "Golden Dessert Spoons", "A set of six gold-tone dessert spoons.", "Cutlery", 599, 749, 9, 220],
  ["wooden-spinning-tops", "HOS-TOY-0001", "Wooden Spinning Tops", "A set of three hand-painted wooden lattu tops.", "Toys", 349, null, 16, 180],
  ["tassel-bag-charm", "HOS-KEY-0002", "Tassel Bag Charm", "A wine-and-gold tassel charm for bags and keys.", "Keychains", 199, null, 22, 40],
];

// A few example products with options, so colour and size choices can be tried in demo mode.
const demoVariants: Record<string, Product["variants"]> = {
  "chandbali-jhumkas": [
    { key: "gold", label: "Gold", stock: 7, price: null },
    { key: "silver", label: "Oxidised silver", stock: 5, price: null },
  ],
  "rose-oud-candle": [
    { key: "small", label: "Small, 150 g", stock: 8, price: null },
    { key: "large", label: "Large, 300 g", stock: 6, price: 749 },
  ],
  "tassel-bag-charm": [
    { key: "wine", label: "Wine", stock: 12, price: null },
    { key: "blush", label: "Blush", stock: 0, price: null },
    { key: "emerald", label: "Emerald", stock: 10, price: null },
  ],
};

export const demoProducts: Product[] = rows.map(
  ([slug, sku, name, description, category, price, mrp, stock, weight_grams], i) => ({
    id: slug,
    slug,
    sku,
    name,
    description: "Example product. " + description,
    category,
    price,
    mrp,
    stock,
    weight_grams,
    images: [],
    active: true,
    gst_rate: 18,
    hsn: "",
    variants: demoVariants[slug] ?? [],
    sort_order: 100,
    created_at: new Date(Date.UTC(2026, 10, 1) - i * 86400000).toISOString(),
  }),
);
