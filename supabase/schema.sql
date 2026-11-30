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
-- Options such as colour or size, each with its own stock:
-- [{ "key": "gold", "label": "Gold", "stock": 5, "price": null }]
-- When a product has options, products.stock is kept equal to the sum of their stock.
alter table public.products add column if not exists variants jsonb not null default '[]';
-- Lower number = shown earlier in "Featured" order. Equal numbers fall back to newest first.
alter table public.products add column if not exists sort_order integer not null default 100;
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
-- 'prepaid' (Razorpay) or 'cod' (cash on delivery). COD orders skip "pending" and start as "paid",
-- which the site shows as "Confirmed"; the money is collected by the courier.
alter table public.orders add column if not exists payment_method text not null default 'prepaid';
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('prepaid', 'cod'));
-- COD handling fee, already included in "shipping".
alter table public.orders add column if not exists cod_fee integer not null default 0;
-- True when a payment arrived for more than was left in stock (two people bought the last piece).
-- Shown in /admin so you can refund or restock.
alter table public.orders add column if not exists stock_short boolean not null default false;
-- True once a cancelled order's stock has been put back, so it is never put back twice.
alter table public.orders add column if not exists stock_returned boolean not null default false;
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
-- Stock. All stock changes happen inside the database, one order at a time, so two
-- customers can never both take the last piece without it being noticed.
-- ============================================================

-- Takes one line's quantity out of stock. Returns false if there was not enough
-- (stock is then set to 0 and the caller decides what to do).
create or replace function public.take_item_stock(p_slug text, p_variant text, p_qty int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ok boolean;
begin
  if coalesce(p_variant, '') = '' then
    update public.products set stock = stock - p_qty
      where slug = p_slug and stock >= p_qty;
    ok := found;
    if not ok then
      update public.products set stock = 0 where slug = p_slug;
    end if;
    return ok;
  end if;

  select exists (
    select 1 from public.products p, jsonb_array_elements(p.variants) v
    where p.slug = p_slug and v->>'key' = p_variant and (v->>'stock')::int >= p_qty
  ) into ok;

  update public.products p set
    variants = (
      select coalesce(jsonb_agg(
        case when v->>'key' = p_variant
          then jsonb_set(v, '{stock}', to_jsonb(greatest((v->>'stock')::int - p_qty, 0)))
          else v end
        order by n), '[]'::jsonb)
      from jsonb_array_elements(p.variants) with ordinality as t(v, n)
    )
    where p.slug = p_slug;
  update public.products p set
    stock = (select coalesce(sum((v->>'stock')::int), 0) from jsonb_array_elements(p.variants) v)
    where p.slug = p_slug;
  return ok;
end;
$$;

-- Puts one line's quantity back (cancelled orders).
create or replace function public.return_item_stock(p_slug text, p_variant text, p_qty int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(p_variant, '') = '' then
    update public.products set stock = stock + p_qty where slug = p_slug;
    return;
  end if;
  update public.products p set
    variants = (
      select coalesce(jsonb_agg(
        case when v->>'key' = p_variant
          then jsonb_set(v, '{stock}', to_jsonb((v->>'stock')::int + p_qty))
          else v end
        order by n), '[]'::jsonb)
      from jsonb_array_elements(p.variants) with ordinality as t(v, n)
    )
    where p.slug = p_slug;
  update public.products p set
    stock = (select coalesce(sum((v->>'stock')::int), 0) from jsonb_array_elements(p.variants) v)
    where p.slug = p_slug;
end;
$$;

-- Takes stock for a whole order. Returns true if anything was short.
create or replace function public.take_order_stock(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  short boolean := false;
begin
  for item in select * from jsonb_array_elements((select items from public.orders where id = p_order_id)) loop
    if not public.take_item_stock(item->>'slug', item->>'variant', (item->>'qty')::int) then
      short := true;
    end if;
  end loop;
  return short;
end;
$$;

-- ============================================================
-- Mark a Razorpay order paid (safe to call twice): reduces stock and counts coupon use.
-- The money has already been taken, so a stock shortfall does not stop it; the order is
-- flagged instead (stock_short) and shows a warning in /admin.
-- ============================================================
drop function if exists public.mark_order_paid(text, text);
create or replace function public.mark_order_paid(p_razorpay_order_id text, p_payment_id text)
returns table (order_id uuid, newly_paid boolean, short boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
  was_short boolean;
begin
  select * into o from public.orders
    where razorpay_order_id = p_razorpay_order_id
    for update;
  if not found then
    return;
  end if;

  if o.status <> 'pending' then
    return query select o.id, false, o.stock_short;
    return;
  end if;

  was_short := public.take_order_stock(o.id);
  update public.orders
    set status = 'paid', razorpay_payment_id = p_payment_id, paid_at = now(), stock_short = was_short
    where id = o.id;

  if o.coupon_code is not null then
    update public.coupons set used_count = used_count + 1 where code = o.coupon_code;
  end if;

  return query select o.id, true, was_short;
end;
$$;

-- ============================================================
-- Confirm a cash-on-delivery order. No money has moved yet, so if anything is out of
-- stock the whole order is refused (nothing is changed) and the customer is told.
-- ============================================================
create or replace function public.confirm_cod_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.payment_method <> 'cod' or o.status <> 'pending' then
    raise exception 'ORDER_NOT_PENDING';
  end if;
  if public.take_order_stock(o.id) then
    raise exception 'OUT_OF_STOCK';  -- rolls back every stock change above
  end if;
  update public.orders set status = 'paid', paid_at = now() where id = o.id;
  if o.coupon_code is not null then
    update public.coupons set used_count = used_count + 1 where code = o.coupon_code;
  end if;
end;
$$;

-- ============================================================
-- Change an order's status from /admin. Cancelling an order that had taken stock puts
-- the stock back (once).
-- ============================================================
create or replace function public.set_order_status(p_order_id uuid, p_status text, p_awb text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
  item jsonb;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  if p_status = 'cancelled' and o.status in ('paid', 'packed') and not o.stock_returned then
    for item in select * from jsonb_array_elements(o.items) loop
      perform public.return_item_stock(item->>'slug', item->>'variant', (item->>'qty')::int);
    end loop;
    update public.orders set stock_returned = true where id = o.id;
  end if;
  update public.orders
    set status = p_status, awb = coalesce(nullif(p_awb, ''), awb)
    where id = o.id;
end;
$$;

revoke all on function public.take_item_stock(text, text, int) from public, anon, authenticated;
revoke all on function public.return_item_stock(text, text, int) from public, anon, authenticated;
revoke all on function public.take_order_stock(uuid) from public, anon, authenticated;
revoke all on function public.mark_order_paid(text, text) from public, anon, authenticated;
revoke all on function public.confirm_cod_order(uuid) from public, anon, authenticated;
revoke all on function public.set_order_status(uuid, text, text) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, text) to service_role;
grant execute on function public.confirm_cod_order(uuid) to service_role;
grant execute on function public.set_order_status(uuid, text, text) to service_role;

-- ============================================================
-- Starter coupon: 10% off orders of ₹499 or more. Change or switch it off in /admin.
-- ============================================================
insert into public.coupons (code, kind, value, min_subtotal, max_discount)
values ('WELCOME10', 'percent', 10, 499, 300)
on conflict (code) do nothing;
