-- House of Sahelii database schema.
-- Run this in Supabase: Dashboard > SQL Editor > New query > paste the whole file > Run.
-- It is safe to run again after updates: it only adds what is missing.

create extension if not exists pgcrypto;

-- ============================================================
-- Products
-- ============================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sku text unique not null,              -- e.g. HOS-JWL-0001 (same code as the barcode label)
  name text not null,
  description text not null default '',
  category text not null,                -- free text, so new categories need no code change
  price integer not null check (price >= 0),            -- rupees, GST included
  mrp integer check (mrp is null or mrp >= price),      -- optional strike-through price
  stock integer not null default 0 check (stock >= 0),
  weight_grams integer not null default 250,
  images text[] not null default '{}',   -- public image links (Cloudflare R2)
  active boolean not null default true,
  created_at timestamptz not null default now()
);
-- GST details for invoices. Confirm the right rate and HSN code for each product with your CA.
alter table public.products add column if not exists gst_rate numeric(4,2) not null default 18;
alter table public.products add column if not exists hsn text not null default '';
create index if not exists products_category_idx on public.products (category);

-- ============================================================
-- Orders
-- ============================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  phone text not null,
  address jsonb not null,                -- { line1, line2, city, state, pincode }
  items jsonb not null,                  -- [{ slug, sku, name, price, qty, weight_grams, gst_rate, hsn }]
  subtotal integer not null,
  shipping integer not null,
  total integer not null,
  status text not null default 'pending'
    check (status in ('pending','paid','packed','shipped','delivered','cancelled','refunded')),
  razorpay_order_id text unique,
  razorpay_payment_id text,
  shiprocket_order_id text,
  shiprocket_shipment_id text,
  awb text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.orders add column if not exists discount integer not null default 0;
alter table public.orders add column if not exists coupon_code text;
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

-- ============================================================
-- Coupons (managed from /admin)
-- ============================================================
create table if not exists public.coupons (
  code text primary key check (code = upper(code) and length(code) between 3 and 30),
  kind text not null check (kind in ('percent', 'flat')),
  value integer not null check (value > 0),          -- percent (1-90) or rupees
  min_subtotal integer not null default 0,
  max_discount integer,                               -- optional cap for percent coupons (rupees)
  max_uses integer,                                   -- empty = unlimited
  used_count integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Wishlists (signed-in customers; guests keep theirs in the browser)
-- ============================================================
create table if not exists public.wishlist_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_slug)
);

-- ============================================================
-- Saved addresses
-- ============================================================
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home',
  name text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null,
  state text not null,
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses (user_id);

-- ============================================================
-- Reviews (only customers who bought the product; shown after you approve them)
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null,
  user_id uuid references auth.users (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null check (length(body) between 3 and 2000),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_slug, user_id)
);
create index if not exists reviews_product_idx on public.reviews (product_slug) where approved;

-- ============================================================
-- Contact form messages
-- ============================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null default '',
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Security (row level security)
-- Writes not listed here go through the website's server, which uses the service role key.
-- ============================================================
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.coupons enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.addresses enable row level security;
alter table public.reviews enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "Anyone can read active products" on public.products;
create policy "Anyone can read active products"
  on public.products for select using (active);

drop policy if exists "Customers can read their own orders" on public.orders;
create policy "Customers can read their own orders"
  on public.orders for select to authenticated using (user_id = auth.uid());

drop policy if exists "Anyone can read approved reviews" on public.reviews;
create policy "Anyone can read approved reviews"
  on public.reviews for select using (approved);

drop policy if exists "Customers manage their own wishlist" on public.wishlist_items;
create policy "Customers manage their own wishlist"
  on public.wishlist_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Customers manage their own addresses" on public.addresses;
create policy "Customers manage their own addresses"
  on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- coupons and contact_messages: no policies, so only the server can read or change them.

-- ============================================================
-- Mark an order paid (safe to call twice): reduces stock and counts coupon use.
-- ============================================================
create or replace function public.mark_order_paid(p_razorpay_order_id text, p_payment_id text)
returns table (order_id uuid, newly_paid boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
  item jsonb;
begin
  select * into o from public.orders
    where razorpay_order_id = p_razorpay_order_id
    for update;
  if not found then
    return;
  end if;

  if o.status <> 'pending' then
    return query select o.id, false;
    return;
  end if;

  update public.orders
    set status = 'paid', razorpay_payment_id = p_payment_id, paid_at = now()
    where id = o.id;

  for item in select * from jsonb_array_elements(o.items) loop
    update public.products
      set stock = greatest(stock - (item->>'qty')::int, 0)
      where slug = item->>'slug';
  end loop;

  if o.coupon_code is not null then
    update public.coupons set used_count = used_count + 1 where code = o.coupon_code;
  end if;

  return query select o.id, true;
end;
$$;

revoke all on function public.mark_order_paid(text, text) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, text) to service_role;

-- ============================================================
-- Starter coupon: 10% off orders of ₹499 or more. Change or switch it off in /admin.
-- ============================================================
insert into public.coupons (code, kind, value, min_subtotal, max_discount)
values ('WELCOME10', 'percent', 10, 499, 300)
on conflict (code) do nothing;
