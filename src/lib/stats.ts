// Dashboard numbers. Pure functions: used by the admin API and by the demo admin.
import { site } from "./config";
import type { Order, Product, Stats } from "./types";

export const PAID_STATUSES = ["paid", "packed", "shipped", "delivered"];
const DAY = 24 * 60 * 60 * 1000;
const IST = 5.5 * 60 * 60 * 1000;

/** Midnight today in India, as a timestamp. */
export function istDayStart(now = Date.now()): number {
  const d = new Date(now + IST);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - IST;
}

export function computeStats(input: {
  recentOrders: Order[]; // at least the last 30 days
  products: Product[];
  byStatus: Record<string, number>;
  newMessages: number;
  pendingReviews: number;
  now?: number;
}): Stats {
  const now = input.now ?? Date.now();
  const paid = input.recentOrders.filter((o) => PAID_STATUSES.includes(o.status));
  const when = (o: Order) => Date.parse(o.paid_at ?? o.created_at);
  const sumSince = (t: number) => paid.filter((o) => when(o) >= t).reduce((s, o) => s + o.total, 0);
  const last30 = paid.filter((o) => when(o) >= now - 30 * DAY);

  const top = new Map<string, { slug: string; name: string; qty: number; revenue: number }>();
  for (const o of last30) {
    for (const i of o.items) {
      const t = top.get(i.slug) ?? { slug: i.slug, name: i.name, qty: 0, revenue: 0 };
      t.qty += i.qty;
      t.revenue += i.qty * i.price;
      top.set(i.slug, t);
    }
  }
  const revenue30 = sumSince(now - 30 * DAY);
  return {
    revenueToday: sumSince(istDayStart(now)),
    revenue7: sumSince(now - 7 * DAY),
    revenue30,
    orders30: last30.length,
    avgOrder30: last30.length ? Math.round(revenue30 / last30.length) : 0,
    toShip: input.byStatus.paid ?? 0,
    byStatus: input.byStatus,
    topProducts: [...top.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
    lowStock: input.products
      .filter((p) => p.active && p.stock <= site.lowStockLevel)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => ({ slug: p.slug, name: p.name, sku: p.sku, stock: p.stock })),
    newMessages: input.newMessages,
    pendingReviews: input.pendingReviews,
  };
}
