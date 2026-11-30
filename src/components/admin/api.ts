"use client";
// One interface for the admin screens, with two implementations:
// realApi talks to the server; demoApi works on example data in memory (nothing is saved).
import { demoProducts } from "@/lib/demo-products";
import { statusChangeProblem } from "@/lib/order-status";
import { computeStats, PAID_STATUSES } from "@/lib/stats";
import { ORDER_STATUSES } from "@/lib/types";
import type { ContactMessage, Coupon, Health, Order, OrderStatus, Product, Review, Stats } from "@/lib/types";

export type ProductInput = Omit<Product, "id"> & { id?: string };

export interface AdminApi {
  demo: boolean;
  stats(): Promise<Stats>;
  health(): Promise<Health>;
  orders(q: string, status: string): Promise<Order[]>;
  setStatus(id: string, status: OrderStatus, awb?: string): Promise<Order>;
  ship(id: string): Promise<Order>;
  products(): Promise<Product[]>;
  saveProduct(p: ProductInput): Promise<Product>;
  upload(photo: Blob, sku: string): Promise<string>;
  coupons(): Promise<Coupon[]>;
  saveCoupon(c: Omit<Coupon, "used_count">): Promise<Coupon>;
  reviews(): Promise<Review[]>;
  setReview(id: string, approved: boolean): Promise<void>;
  deleteReview(id: string): Promise<void>;
  messages(): Promise<ContactMessage[]>;
  setHandled(id: string, handled: boolean): Promise<void>;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}
const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const realApi: AdminApi = {
  demo: false,
  stats: async () => (await call<{ stats: Stats }>("/api/admin/stats")).stats,
  health: async () => (await call<{ health: Health }>("/api/admin/health")).health,
  orders: async (q, status) =>
    (await call<{ orders: Order[] }>(`/api/admin/orders?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`)).orders,
  setStatus: async (id, status, awb) => (await call<{ order: Order }>("/api/admin/orders", json("PATCH", { id, status, awb }))).order,
  ship: async (id) => (await call<{ order: Order }>("/api/admin/ship", json("POST", { id }))).order,
  products: async () => (await call<{ products: Product[] }>("/api/admin/products")).products,
  saveProduct: async (p) => (await call<{ product: Product }>("/api/admin/products", json("POST", p))).product,
  upload: async (photo, sku) => {
    const form = new FormData();
    form.append("file", new File([photo], "photo.webp", { type: "image/webp" }));
    form.append("sku", sku);
    return (await call<{ url: string }>("/api/admin/upload", { method: "POST", body: form })).url;
  },
  coupons: async () => (await call<{ coupons: Coupon[] }>("/api/admin/coupons")).coupons,
  saveCoupon: async (c) => (await call<{ coupon: Coupon }>("/api/admin/coupons", json("POST", c))).coupon,
  reviews: async () => (await call<{ reviews: Review[] }>("/api/admin/reviews")).reviews,
  setReview: async (id, approved) => void (await call("/api/admin/reviews", json("PATCH", { id, approved }))),
  deleteReview: async (id) => void (await call("/api/admin/reviews", json("DELETE", { id }))),
  messages: async () => (await call<{ messages: ContactMessage[] }>("/api/admin/messages")).messages,
  setHandled: async (id, handled) => void (await call("/api/admin/messages", json("PATCH", { id, handled }))),
};

// ---------------- demo data ----------------

const HOUR = 60 * 60 * 1000;
function sampleOrders(): Order[] {
  const now = Date.now();
  const p = (slug: string) => demoProducts.find((x) => x.slug === slug) as Product;
  const line = (slug: string, qty: number) => {
    const x = p(slug);
    return { slug: x.slug, sku: x.sku, name: x.name, price: x.price, qty, weight_grams: x.weight_grams, gst_rate: 18, hsn: "" };
  };
  const make = (n: number, hoursAgo: number, status: OrderStatus, name: string, city: string, state: string, items: ReturnType<typeof line>[], coupon?: string, extra: Partial<Order> = {}): Order => {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const discount = coupon ? Math.min(300, Math.floor(subtotal / 10)) : 0;
    const codFee = extra.payment_method === "cod" ? 49 : 0;
    const shipping = (subtotal - discount >= 599 ? 0 : 70) + codFee;
    const created = new Date(now - hoursAgo * HOUR).toISOString();
    return {
      id: `demo-${n}`,
      order_number: `HOS-DEMO-00${n}`,
      user_id: null,
      name,
      email: `${name.split(" ")[0].toLowerCase()}@example.com`,
      phone: "9876543210",
      address: { line1: `${10 + n} Example Street`, line2: "", city, state, pincode: "411001" },
      items,
      subtotal,
      discount,
      coupon_code: coupon ?? null,
      shipping,
      total: subtotal - discount + shipping,
      status,
      razorpay_order_id: null,
      razorpay_payment_id: status === "pending" ? null : `pay_DEMO${n}`,
      shiprocket_order_id: ["packed", "shipped", "delivered"].includes(status) ? `DEMO-${n}` : null,
      shiprocket_shipment_id: null,
      awb: ["shipped", "delivered"].includes(status) ? `DEMOAWB${n}` : null,
      created_at: created,
      paid_at: status === "pending" ? null : created,
      payment_method: "prepaid",
      cod_fee: codFee,
      stock_short: false,
      stock_returned: false,
      ...extra,
    };
  };
  return [
    make(1, 2, "paid", "Asha Rao", "Pune", "Maharashtra", [line("chandbali-jhumkas", 1), line("dil-jharokha-keychain", 2)], "WELCOME10"),
    make(2, 20, "paid", "Meera Iyer", "Chennai", "Tamil Nadu", [line("gulabi-chai-cup-set", 1)], undefined, { payment_method: "cod", razorpay_payment_id: null }),
    make(7, 30, "paid", "Pooja Nair", "Kochi", "Kerala", [line("jharokha-lantern", 2)], undefined, { stock_short: true }),
    make(3, 50, "packed", "Kavya Singh", "Delhi", "Delhi", [line("marigold-toran", 2), line("jharokha-lantern", 1)]),
    make(4, 90, "shipped", "Nisha Patel", "Ahmedabad", "Gujarat", [line("saheli-gift-box", 1)]),
    make(5, 200, "delivered", "Ritu Sharma", "Jaipur", "Rajasthan", [line("pearl-hair-pins", 3)]),
    make(6, 5, "pending", "Ananya Das", "Kolkata", "West Bengal", [line("golden-bauble-set", 1)]),
  ];
}

export function makeDemoApi(): AdminApi {
  let orders = sampleOrders();
  let products: Product[] = demoProducts.map((x, i) => ({ ...x, stock: i === 2 ? 2 : i === 5 ? 1 : x.stock }));
  let coupons: Coupon[] = [
    { code: "WELCOME10", kind: "percent", value: 10, min_subtotal: 499, max_discount: 300, max_uses: null, used_count: 1, starts_at: null, ends_at: null, active: true },
    { code: "DIWALI200", kind: "flat", value: 200, min_subtotal: 1499, max_discount: null, max_uses: 100, used_count: 0, starts_at: null, ends_at: null, active: false },
  ];
  let reviews: Review[] = [
    { id: "r1", product_slug: "pearl-hair-pins", name: "Ritu S. (example)", rating: 5, body: "Example review waiting for approval. Real reviews come from customers who bought the product.", approved: false, created_at: new Date().toISOString() },
  ];
  let messages: ContactMessage[] = [
    { id: "m1", name: "Example customer", email: "customer@example.com", phone: "", message: "Example message: do you take bulk orders of gift boxes for a wedding?", handled: false, created_at: new Date().toISOString() },
  ];
  const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 150));
  const find = (id: string) => {
    const o = orders.find((x) => x.id === id);
    if (!o) throw new Error("Order not found.");
    return o;
  };

  return {
    demo: true,
    stats: async () => {
      const byStatus: Record<string, number> = {};
      ORDER_STATUSES.forEach((s) => (byStatus[s] = orders.filter((o) => o.status === s).length));
      return wait(
        computeStats({
          recentOrders: orders,
          products,
          byStatus,
          newMessages: messages.filter((m) => !m.handled).length,
          pendingReviews: reviews.filter((r) => !r.approved).length,
        }),
      );
    },
    health: async () =>
      wait(
        ["Supabase (database)", "Admin access", "Razorpay (payments)", "Resend (emails)", "Cloudflare R2 (photos)", "Shiprocket (shipping)", "Invoice seller details"].map(
          (service) => ({ service, configured: false, ok: null, detail: "Not connected yet (demo mode)." }),
        ),
      ),
    orders: async (q, status) => {
      const t = q.trim().toLowerCase();
      return wait(
        orders.filter(
          (o) =>
            (!status || o.status === status) &&
            (!t || [o.order_number, o.name, o.email, o.phone].some((v) => v.toLowerCase().includes(t))),
        ),
      );
    },
    setStatus: async (id, status, awb) => {
      const o = find(id);
      const why = statusChangeProblem(o.status, status);
      if (why) throw new Error(why);
      const next = { ...o, status, awb: awb?.trim() || o.awb };
      orders = orders.map((x) => (x.id === id ? next : x));
      return wait(next);
    },
    ship: async (id) => {
      const o = find(id);
      if (o.status !== "paid") throw new Error("Only paid orders can be sent to Shiprocket.");
      const next: Order = { ...o, status: "packed", shiprocket_order_id: "DEMO-SR-" + o.order_number.slice(-1) };
      orders = orders.map((x) => (x.id === id ? next : x));
      return wait(next);
    },
    products: async () => wait(products),
    saveProduct: async (input) => {
      if (!input.name.trim() || !input.sku.trim() || !input.category.trim()) throw new Error("Name, product code and category are required.");
      const slug = input.slug || input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const saved: Product = { ...input, id: input.id ?? "demo-" + slug, slug };
      products = [saved, ...products.filter((x) => x.id !== saved.id)];
      return wait(saved);
    },
    upload: async (photo) => wait(URL.createObjectURL(photo)),
    coupons: async () => wait(coupons),
    saveCoupon: async (c) => {
      const existing = coupons.find((x) => x.code === c.code);
      const saved: Coupon = { ...c, used_count: existing?.used_count ?? 0 };
      coupons = [saved, ...coupons.filter((x) => x.code !== c.code)];
      return wait(saved);
    },
    reviews: async () => wait(reviews),
    setReview: async (id, approved) => {
      reviews = reviews.map((r) => (r.id === id ? { ...r, approved } : r));
      await wait(null);
    },
    deleteReview: async (id) => {
      reviews = reviews.filter((r) => r.id !== id);
      await wait(null);
    },
    messages: async () => wait(messages),
    setHandled: async (id, handled) => {
      messages = messages.map((m) => (m.id === id ? { ...m, handled } : m));
      await wait(null);
    },
  };
}

export const isPaid = (o: Order) => PAID_STATUSES.includes(o.status);
