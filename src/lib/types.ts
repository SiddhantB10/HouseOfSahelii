export type Product = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  price: number;
  mrp: number | null;
  stock: number;
  weight_grams: number;
  images: string[];
  active: boolean;
  gst_rate: number;
  hsn: string;
  /** Options such as colour or size. Empty for a plain product. */
  variants: Variant[];
  sort_order: number;
  created_at?: string;
};

export type Variant = {
  key: string; // short id, e.g. "gold"
  label: string; // shown to customers, e.g. "Gold"
  stock: number;
  price: number | null; // null = same as the product
};

export type PaymentMethod = "prepaid" | "cod";

export type Address = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

export type Customer = {
  name: string;
  email: string;
  phone: string;
  address: Address;
};

export type SavedAddress = Address & {
  id: string;
  label: string;
  name: string;
  phone: string;
  is_default: boolean;
};

export type OrderItem = {
  slug: string;
  sku: string;
  name: string;
  price: number;
  qty: number;
  weight_grams: number;
  gst_rate?: number;
  hsn?: string;
  /** Variant key, when the product has options. The label is already part of `name`. */
  variant?: string;
};

export type OrderStatus =
  | "pending"
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export type Order = {
  id: string;
  order_number: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string;
  address: Address;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  coupon_code: string | null;
  shipping: number;
  total: number;
  status: OrderStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  shiprocket_order_id: string | null;
  shiprocket_shipment_id: string | null;
  awb: string | null;
  created_at: string;
  paid_at: string | null;
  payment_method: PaymentMethod;
  cod_fee: number;
  stock_short: boolean;
  stock_returned: boolean;
};

export type Coupon = {
  code: string;
  kind: "percent" | "flat";
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
};

export type Review = {
  id: string;
  product_slug: string;
  name: string;
  rating: number;
  body: string;
  approved: boolean;
  created_at: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  handled: boolean;
  created_at: string;
};

export type Stats = {
  revenueToday: number;
  revenue7: number;
  revenue30: number;
  orders30: number;
  avgOrder30: number;
  toShip: number;
  byStatus: Record<string, number>;
  topProducts: Array<{ slug: string; name: string; qty: number; revenue: number }>;
  lowStock: Array<{ slug: string; name: string; sku: string; stock: number }>;
  newMessages: number;
  pendingReviews: number;
};

export type Health = Array<{ service: string; configured: boolean; ok: boolean | null; detail: string }>;
